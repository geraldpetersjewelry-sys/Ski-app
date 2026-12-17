import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Trash2, ShieldCheck, ShieldAlert, Send, Globe } from "lucide-react";
import { supabase } from "../lib/supabase";
import { skiAi } from "../lib/skiAi";
import { Card, SkiButton, Field, inputClass, inputStyle, EmptyHint, Tag } from "./ui";
import { markdownToHtml } from "../lib/markdown";

interface SavedLink {
  id: string;
  url: string;
  instruction: string;
  result: string | null;
  status: string;
}

interface Turn {
  id: string;
  role: "user" | "ski";
  text: string;
}

async function fetchPage(url: string): Promise<string> {
  try {
    const res = await fetch(`https://r.jina.ai/${url}`);
    if (res.ok) {
      const text = await res.text();
      if (text.trim()) return text;
    }
  } catch {
    // fall through
  }
  try {
    const res = await fetch(url);
    return await res.text();
  } catch {
    return "";
  }
}

export default function LinkRunner() {
  const [url, setUrl] = useState("");
  const [links, setLinks] = useState<SavedLink[]>([]);
  const [pageLoaded, setPageLoaded] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [pageContent, setPageContent] = useState("");
  const [activeUrl, setActiveUrl] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [safety, setSafety] = useState<string | null>(null);
  const [safetyBusy, setSafetyBusy] = useState(false);
  const [listError, setListError] = useState("");

  useEffect(() => {
    supabase
      .from("saved_links")
      .select("id, url, instruction, result, status")
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (data) setLinks(data);
      });
  }, []);

  async function openSite() {
    let target = url.trim();
    if (!target) return;
    if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
    try {
      new URL(target);
    } catch {
      setPageError("Please enter a valid URL like example.com/page");
      return;
    }
    setPageError("");
    setPageLoading(true);
    setActiveUrl(target);
    setTurns([]);
    setSafety(null);
    try {
      const content = await fetchPage(target);
      const trimmed = content.slice(0, 12000);
      if (!trimmed) {
        setPageLoaded(true);
        setPageContent("");
        setPageError("Ski couldn't read that page (it may block readers or need sign-in). You can still ask questions about the link or run a safety check.");
        return;
      }
      setPageContent(trimmed);
      setPageLoaded(true);
      const first = await skiAi({
        prompt: `I opened this website: ${target}\nHere is its content:\n"""\n${trimmed.slice(0, 6000)}\n"""\nIn 2-3 short sentences, tell me what this page is and what you can do with it for me.`,
        mode: "page",
        grounding: false,
      });
      setTurns([{ id: crypto.randomUUID(), role: "ski", text: first }]);
    } catch {
      setPageLoaded(true);
      setPageContent("");
      setPageError("Ski couldn't read that page right now. You can still run a safety check on the link.");
    } finally {
      setPageLoading(false);
    }
  }

  async function checkSafety() {
    if (!activeUrl || safetyBusy) return;
    setSafetyBusy(true);
    try {
      const reply = await skiAi({
        prompt: `Safety-check this website for me: ${activeUrl}\n${pageContent ? `Page content sample:\n"""\n${pageContent.slice(0, 5000)}\n"""` : "I could not read the page content - judge from what you know about this domain."}\n\nUse your knowledge and web search. Reply in this exact structure:\n**Verdict:** Safe / Caution / Unsafe\n**Why:** 2-3 sentences on reputation, HTTPS, reported scams or malware, and content safety.\n**Advice:** one short sentence on whether to open it on my phone.`,
        mode: "assistant",
        grounding: true,
      });
      setSafety(reply);
    } catch (err) {
      setSafety(`Could not complete the safety check: ${err instanceof Error ? err.message : "unknown error"}`);
    } finally {
      setSafetyBusy(false);
    }
  }

  async function sendChat() {
    const text = chatInput.trim();
    if (!text || chatBusy) return;
    setChatBusy(true);
    setChatInput("");
    setTurns((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text }]);
    try {
      const reply = await skiAi({
        prompt: pageContent
          ? `Website: ${activeUrl}\nPage content:\n"""\n${pageContent}\n"""\n\nMy instruction: ${text}\n\nDo what I asked using this page (summarize, extract, draft, rewrite, analyze - whatever I asked). Answer in markdown.`
          : `Website: ${activeUrl}\n\nMy instruction: ${text}\n\nThe page content could not be fetched. Help me anyway from what you know or can search about this site. Answer in markdown.`,
        mode: "page",
        grounding: false,
      });
      setTurns((prev) => [...prev, { id: crypto.randomUUID(), role: "ski", text: reply }]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "ski", text: `Sorry - ${err instanceof Error ? err.message : "I couldn't process that instruction."}` },
      ]);
    } finally {
      setChatBusy(false);
    }
  }

  async function removeLink(id: string) {
    await supabase.from("saved_links").delete().eq("id", id);
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  function resetPage() {
    setPageLoaded(false);
    setPageContent("");
    setActiveUrl("");
    setTurns([]);
    setSafety(null);
    setPageError("");
    setUrl("");
  }

  if (pageLoaded) {
    return (
      <div className="space-y-3">
        <Card>
          <div className="flex items-center gap-2">
            <Globe size={16} style={{ color: "var(--ski-accent)" }} />
            <p className="min-w-0 flex-1 truncate text-sm font-bold" style={{ color: "var(--ski-text)" }}>
              {activeUrl.replace(/^https?:\/\//, "")}
            </p>
            <SkiButton variant="ghost" onClick={resetPage}>New link</SkiButton>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <SkiButton variant="ghost" onClick={() => window.open(activeUrl, "_blank")}>
              <ExternalLink size={14} /> Open site
            </SkiButton>
            <SkiButton variant="ghost" onClick={checkSafety} disabled={safetyBusy}>
              {safetyBusy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
              Safety check
            </SkiButton>
          </div>
          {pageError && (
            <p className="mt-2 rounded-lg px-3 py-2 text-xs" style={{ color: "#B8860B", backgroundColor: "rgba(184,134,11,0.08)" }}>
              {pageError}
            </p>
          )}
        </Card>

        {safety && (
          <Card>
            <div className="mb-2 flex items-center gap-2">
              {/unsafe|caution/i.test(safety) ? (
                <ShieldAlert size={15} style={{ color: "#C0392B" }} />
              ) : (
                <ShieldCheck size={15} style={{ color: "#1E7D46" }} />
              )}
              <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)" }}>Website safety report</h3>
            </div>
            <div
              className="ski-prose text-xs"
              style={{ color: "var(--ski-text)" }}
              dangerouslySetInnerHTML={{ __html: markdownToHtml(safety) }}
            />
          </Card>
        )}

        {turns.map((turn) =>
          turn.role === "user" ? (
            <div key={turn.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm" style={{ backgroundColor: "var(--ski-accent)", color: "#fff" }}>
                {turn.text}
              </div>
            </div>
          ) : (
            <div key={turn.id} className="flex justify-start">
              <Card className="max-w-[92%]">
                <div
                  className="ski-prose text-sm"
                  style={{ color: "var(--ski-text)" }}
                  dangerouslySetInnerHTML={{ __html: markdownToHtml(turn.text) }}
                />
              </Card>
            </div>
          )
        )}

        {chatBusy && (
          <Card className="flex items-center gap-2 px-4 py-3">
            <Loader2 size={14} className="animate-spin" style={{ color: "var(--ski-accent)" }} />
            <span className="text-xs font-semibold" style={{ color: "var(--ski-subtext)" }}>Ski is working on the page...</span>
          </Card>
        )}

        <div
          className="sticky bottom-0 flex items-end gap-2 border-t pt-3"
          style={{
            backgroundColor: "var(--ski-bg)",
            borderColor: "var(--ski-border)",
            paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))",
          }}
        >
          <textarea
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendChat();
              }
            }}
            rows={1}
            placeholder='Tell Ski what to do with this page, e.g. "extract every price into a list"'
            className={`${inputClass} max-h-32 flex-1 resize-none py-3`}
            style={inputStyle()}
          />
          <SkiButton onClick={sendChat} disabled={chatBusy || !chatInput.trim()} className="!px-3">
            {chatBusy ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
          </SkiButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <Field label="Website URL">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && openSite()}
            placeholder="https://example.com/article"
            className={inputClass}
            style={inputStyle()}
            inputMode="url"
          />
        </Field>
        <SkiButton onClick={openSite} disabled={pageLoading || !url.trim()} className="mt-3 w-full">
          {pageLoading ? <Loader2 size={16} className="animate-spin" /> : <Globe size={16} />}
          {pageLoading ? "Reading the page..." : "Open with Ski"}
        </SkiButton>
        <p className="mt-2 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
          Ski opens the page in a private discussion, then you tell it what to do - summarize, extract, draft, rewrite,
          analyze. The Safety Check button also judges whether a site is safe to open on your phone.
        </p>
        {pageError && !pageLoading && (
          <p className="mt-2 rounded-lg px-3 py-2 text-xs" style={{ color: "#C0392B", backgroundColor: "rgba(192,57,43,0.08)" }}>
            {pageError}
          </p>
        )}
      </Card>

      {links.length === 0 ? (
        <EmptyHint>No saved links yet.</EmptyHint>
      ) : (
        links.map((link) => (
          <Card key={link.id}>
            <div className="mb-2 flex items-start justify-between gap-2">
              <p className="min-w-0 flex-1 truncate text-sm font-bold" style={{ color: "var(--ski-text)" }}>
                {link.url.replace(/^https?:\/\//, "")}
              </p>
              <Tag color={link.status === "done" ? "#1E7D46" : link.status === "error" ? "#C0392B" : undefined}>
                {link.status}
              </Tag>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <SkiButton variant="ghost" onClick={() => { setUrl(link.url); openSite(); }}>
                <ExternalLink size={14} /> Reopen
              </SkiButton>
              <SkiButton variant="ghost" onClick={() => removeLink(link.id)} aria-label="Delete link">
                <Trash2 size={14} />
              </SkiButton>
            </div>
            {link.result && (
              <div
                className="ski-prose mt-3 rounded-xl p-3 text-xs"
                style={{ backgroundColor: "var(--ski-bg)", color: "var(--ski-text)" }}
                dangerouslySetInnerHTML={{ __html: markdownToHtml(link.result) }}
              />
            )}
          </Card>
        ))
      )}
      {listError && (
        <p className="rounded-xl px-3 py-2 text-xs font-semibold" style={{ color: "#C0392B", backgroundColor: "rgba(192,57,43,0.08)" }}>
          {listError}
        </p>
      )}
    </div>
  );
}
