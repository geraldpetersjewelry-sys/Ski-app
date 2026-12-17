import { useEffect, useRef, useState } from "react";
import { Sparkles, Loader2, Copy, Zap, Search, ArrowUp, Microscope, X } from "lucide-react";
import { ENGINES, engineUrl } from "../lib/engines";
import { skiAi, SkiAiError, parseCommand, parseExpenseAmount, type ParsedAction } from "../lib/skiAi";
import { supabase } from "../lib/supabase";
import { SkiButton, Card, inputClass, inputStyle } from "./ui";
import { VoiceButton, useVoiceInput } from "./voice";
import { SkiIcon } from "./SkiIcon";
import { markdownToHtml } from "../lib/markdown";

export { openApp } from "./AskSkiHelpers";

interface ActionCard {
  action: ParsedAction;
  done: boolean;
  label: string;
}

interface ChatTurn {
  id: string;
  role: "user" | "ski";
  text: string;
  deep?: boolean;
}

function actionLabel(a: ParsedAction): string {
  switch (a.type) {
    case "task": return `Add task "${a.payload.title}"`;
    case "reminder": return `Add reminder "${a.payload.title}"`;
    case "note": return "Save note";
    case "expense": return "Log expense";
    case "message": return "Draft message";
    case "open": return `Open ${a.payload.app}`;
    default: return "Run";
  }
}

export default function SkiAiPage() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [query, setQuery] = useState("");
  const [deep, setDeep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionCard, setActionCard] = useState<ActionCard | null>(null);
  const [enginesOpen, setEnginesOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const voice = useVoiceInput((text) => setQuery((q) => (q ? `${q} ${text}` : text)));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  async function runAction(card: ActionCard) {
    const a = card.action;
    try {
      if (a.type === "task" || a.type === "reminder") {
        let dueAt: string | null = null;
        if (a.type === "reminder" && a.payload.when) {
          const parsed = new Date(a.payload.when);
          dueAt = isNaN(parsed.getTime()) ? null : parsed.toISOString();
        }
        await supabase.from("tasks").insert({
          title: a.payload.title ?? "Task",
          priority: "medium",
          due_at: dueAt,
        });
      } else if (a.type === "note") {
        await supabase.from("notes").insert({ title: a.payload.body?.slice(0, 60) ?? "Note", body: a.payload.body ?? "" });
      } else if (a.type === "expense") {
        const { amount, note } = parseExpenseAmount(a.payload.detail ?? "");
        await supabase.from("expenses").insert({ kind: "expense", amount, category: "Other", note });
      }
      setActionCard({ ...card, done: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run action");
    }
  }

  async function ask() {
    const text = query.trim();
    if (!text || busy) return;
    const isDeep = deep;
    setBusy(true);
    setError("");
    setActionCard(null);
    setTurns((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text }]);
    setQuery("");

    try {
      const command = parseCommand(text);
      if (command) {
        const card = { action: command, done: false, label: actionLabel(command) };
        setActionCard(card);
        setTurns((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: "ski", text: `Ready to run: **${card.label}**. Tap Run to confirm.` },
        ]);
        return;
      }

      const reply = await skiAi({ prompt: text, mode: isDeep ? "deep" : "assistant", grounding: true });
      setTurns((prev) => [...prev, { id: crypto.randomUUID(), role: "ski", text: reply, deep: isDeep }]);
      await supabase.from("ai_chats").insert({ mode: isDeep ? "deep" : "assistant", user_message: text, ai_reply: reply });
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "ski",
          text: err instanceof SkiAiError
            ? err.message
            : "Ski couldn't complete that request. Please try again.",
          deep: isDeep,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col">
      {/* Chat thread */}
      <div className="min-h-0 flex-1 space-y-3 pb-4">
        {turns.length === 0 && !busy && (
          <div className="ski-fade mx-auto max-w-md py-10 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: "var(--ski-highlight)" }}>
              <SkiIcon name="ai" size={28} />
            </div>
            <h2 className="text-xl font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
              Ski (Ai)
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--ski-subtext)" }}>
              Ask anything - news, facts, advice, research. Ski answers with live web results.
            </p>
          </div>
        )}

        {turns.map((turn) =>
          turn.role === "user" ? (
            <div key={turn.id} className="flex justify-end">
              <div
                className="max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm"
                style={{ backgroundColor: "var(--ski-accent)", color: "#fff" }}
              >
                {turn.text}
              </div>
            </div>
          ) : (
            <div key={turn.id} className="flex justify-start">
              <Card className="max-w-[92%]">
                {turn.deep && (
                  <span className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide" style={{ color: "var(--ski-accent)" }}>
                    <Microscope size={11} /> Deep research
                  </span>
                )}
                <div
                  className="ski-prose text-sm"
                  style={{ color: "var(--ski-text)" }}
                  dangerouslySetInnerHTML={{ __html: markdownToHtml(turn.text) }}
                />
                <div className="mt-2 flex justify-end">
                  <button
                    onClick={() => navigator.clipboard.writeText(turn.text).catch(() => {})}
                    className="rounded-lg p-1.5"
                    style={{ color: "var(--ski-subtext)" }}
                    aria-label="Copy answer"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </Card>
            </div>
          )
        )}

        {busy && (
          <div className="flex justify-start">
            <Card className="flex items-center gap-2 px-4">
              <Loader2 size={15} className="animate-spin" style={{ color: "var(--ski-accent)" }} />
              <span className="text-xs font-semibold" style={{ color: "var(--ski-subtext)" }}>
                {deep ? "Researching multiple sources..." : "Thinking..."}
              </span>
            </Card>
          </div>
        )}

        {actionCard && (
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: "var(--ski-highlight)", color: "var(--ski-accent)" }}>
                <Zap size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold" style={{ color: "var(--ski-text)" }}>{actionCard.label}</p>
                {actionCard.done && <p className="text-xs" style={{ color: "#1E7D46" }}>Done</p>}
              </div>
              {!actionCard.done && (
                <SkiButton onClick={() => runAction(actionCard)}>Run</SkiButton>
              )}
            </div>
          </Card>
        )}

        {error && (
          <p className="rounded-xl px-3 py-2 text-xs font-semibold" style={{ color: "#C0392B", backgroundColor: "rgba(192,57,43,0.08)" }}>
            {error}
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div
        className="sticky bottom-0 border-t pt-3"
        style={{
          backgroundColor: "var(--ski-bg)",
          borderColor: "var(--ski-border)",
          paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))",
        }}
      >
        <div className="mb-2 flex gap-1.5">
          <button
            onClick={() => setDeep(false)}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95"
            style={!deep ? { backgroundColor: "var(--ski-accent)", color: "#fff" } : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }}
          >
            <Sparkles size={11} /> Ask
          </button>
          <button
            onClick={() => setDeep(true)}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95"
            style={deep ? { backgroundColor: "var(--ski-accent)", color: "#fff" } : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }}
          >
            <Microscope size={11} /> Deep Search
          </button>
          <button
            onClick={() => setEnginesOpen(true)}
            className="ml-auto flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold"
            style={{ backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }}
          >
            <Search size={11} /> Other engines
          </button>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask();
              }
            }}
            rows={1}
            placeholder={deep ? "Research a topic in depth..." : "Ask Ski anything..."}
            className={`${inputClass} max-h-32 flex-1 resize-none py-3`}
            style={inputStyle()}
          />
          <VoiceButton listening={voice.listening} supported={voice.supported} onToggle={voice.toggle} />
          <SkiButton onClick={ask} disabled={busy || !query.trim()} className="!px-3">
            {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowUp size={17} />}
          </SkiButton>
        </div>
      </div>

      {/* Other search engines drawer */}
      {enginesOpen && (
        <div
          className="fixed inset-0 z-50"
          style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
          onClick={() => setEnginesOpen(false)}
        >
          <div
            className="ski-sheet absolute bottom-0 left-0 right-0 mx-auto max-w-lg rounded-t-3xl p-5"
            style={{
              backgroundColor: "var(--ski-card)",
              paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>Other search engines</h3>
              <button onClick={() => setEnginesOpen(false)} className="rounded-full p-2" style={{ backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ENGINES.map((e) => (
                <SkiButton
                  key={e.id}
                  variant="ghost"
                  onClick={() => {
                    const q = query.trim() || turns.filter((t) => t.role === "user").slice(-1)[0]?.text || "";
                    window.open(engineUrl(e, q), "_blank");
                  }}
                >
                  <Search size={14} /> {e.name}
                </SkiButton>
              ))}
            </div>
            <p className="mt-3 text-[11px]" style={{ color: "var(--ski-subtext)" }}>
              Opens your last question on that engine. Ask mode already blends live web results into Ski's answers automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
