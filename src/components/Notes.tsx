import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Pin, Search, FileUp, Loader2, Sparkles } from "lucide-react";
import { supabase } from "../lib/supabase";
import { skiAi } from "../lib/skiAi";
import { Card, SkiButton, Field, inputClass, inputStyle, EmptyHint } from "./ui";
import { markdownToHtml } from "../lib/markdown";

interface Note {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updated_at: string;
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [docBusy, setDocBusy] = useState(false);
  const [docName, setDocName] = useState("");
  const [docSummary, setDocSummary] = useState<{ name: string; html: string } | null>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase
      .from("notes")
      .select("id, title, body, pinned, updated_at")
      .order("updated_at", { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (data) setNotes(data);
        setLoading(false);
      });
  }, []);

  async function addNote() {
    if (!title.trim() && !body.trim()) return;
    const { data, error } = await supabase
      .from("notes")
      .insert({ title: title.trim() || "Note", body })
      .select("id, title, body, pinned, updated_at")
      .maybeSingle();
    if (!error && data) {
      setNotes((prev) => [data, ...prev]);
      setTitle("");
      setBody("");
    }
  }

  async function togglePin(note: Note) {
    const pinned = !note.pinned;
    await supabase.from("notes").update({ pinned }).eq("id", note.id);
    setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, pinned } : n)));
  }

  async function removeNote(id: string) {
    await supabase.from("notes").delete().eq("id", id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  async function handleDoc(file: File) {
    setDocBusy(true);
    setDocName("");
    setDocSummary(null);
    try {
      let text = "";
      if (/\.pdf$/i.test(file.name)) {
        const { getDocument } = await import("pdfjs-dist");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (getDocument as any).GlobalWorkerOptions.workerSrc = worker.default as unknown as string;
        const pdf = await getDocument({ data: await file.arrayBuffer() }).promise;
        let out = "";
        for (let i = 1; i <= Math.min(pdf.numPages, 30); i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          out += content.items.map((item) => ("str" in item ? item.str : "")).join(" ") + "\n";
        }
        text = out;
      } else if (/\.docx$/i.test(file.name)) {
        const mammoth = await import("mammoth/mammoth.browser");
        const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        text = result.value;
      } else {
        text = await file.text();
      }
      const trimmed = text.replace(/\s+/g, " ").trim().slice(0, 12000);
      if (!trimmed) throw new Error("No readable text found in that document (scanned PDFs need OCR)");
      setDocName(file.name.replace(/\.(pdf|docx|txt|md)$/i, ""));
      const summary = await skiAi({
        prompt: `Summarize and break down this document. Use markdown sections: '## Summary' (3-5 bullets), '## Key points', '## Breakdown' (short paragraphs), and '## Worth remembering'.\n\nDocument: ${file.name}\n\n"""\n${trimmed}\n"""`,
        mode: "assistant",
        grounding: false,
      });
      setDocSummary({ name: file.name, html: markdownToHtml(summary) });
    } catch (err) {
      setDocSummary({ name: file.name, html: `<p>${err instanceof Error ? err.message : "Could not read that document"}</p>` });
    } finally {
      setDocBusy(false);
    }
  }

  async function saveSummaryAsNote() {
    if (!docSummary) return;
    await supabase.from("notes").insert({
      title: `Summary: ${docSummary.name}`.slice(0, 80),
      body: docSummary.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000),
    });
    setDocSummary(null);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const list = q
      ? notes.filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
      : notes;
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [notes, search]);

  return (
    <div className="space-y-4">
      <Card>
        <button
          onClick={() => docInputRef.current?.click()}
          disabled={docBusy}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed py-4 text-sm font-semibold transition-colors"
          style={{ borderColor: "var(--ski-border)", color: "var(--ski-accent)" }}
        >
          {docBusy ? <Loader2 size={18} className="animate-spin" /> : <FileUp size={18} />}
          {docBusy ? "Reading & summarizing..." : "Upload PDF / DOCX / TXT to summarize"}
        </button>
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleDoc(f);
            e.target.value = "";
          }}
        />
        {docSummary && (
          <div className="mt-3">
            <div
              className="ski-prose rounded-xl p-3 text-xs"
              style={{ backgroundColor: "var(--ski-bg)", color: "var(--ski-text)" }}
              dangerouslySetInnerHTML={{ __html: docSummary.html }}
            />
            <SkiButton variant="ghost" className="mt-2 w-full" onClick={saveSummaryAsNote}>
              <Sparkles size={14} /> Save summary as note
            </SkiButton>
          </div>
        )}
      </Card>

      <Card>
        <div className="space-y-3">
          <Field label="New note">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className={inputClass} style={inputStyle()} />
          </Field>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Write your note or study material..."
            className={inputClass}
            style={{ ...inputStyle(), resize: "vertical" }}
          />
          <SkiButton onClick={addNote} className="w-full">
            <Plus size={16} /> Save note
          </SkiButton>
        </div>
      </Card>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--ski-subtext)" }} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes..."
          className={`${inputClass} pl-9`}
          style={inputStyle()}
        />
      </div>

      {loading ? (
        <EmptyHint>Loading notes...</EmptyHint>
      ) : filtered.length === 0 ? (
        <EmptyHint>No notes found.</EmptyHint>
      ) : (
        filtered.map((note) => (
          <Card key={note.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold" style={{ color: "var(--ski-text)" }}>{note.title}</p>
                {note.body && (
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs" style={{ color: "var(--ski-subtext)" }}>
                    {note.body}
                  </p>
                )}
              </div>
              <div className="flex flex-shrink-0 gap-1">
                <button
                  onClick={() => togglePin(note)}
                  className="rounded-lg p-2"
                  style={{ color: note.pinned ? "var(--ski-accent)" : "var(--ski-subtext)" }}
                  aria-label={note.pinned ? "Unpin note" : "Pin note"}
                >
                  <Pin size={15} fill={note.pinned ? "currentColor" : "none"} />
                </button>
                <button onClick={() => removeNote(note.id)} className="rounded-lg p-2" style={{ color: "#C0392B" }} aria-label="Delete note">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
