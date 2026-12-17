import { useRef, useState } from "react";
import { Play, Save, Loader2, Eraser, Terminal, Code2 } from "lucide-react";
import { Card, SkiButton, EmptyHint } from "./ui";

type LangId = "python" | "javascript" | "java" | "cpp";

const LANGS: Array<{
  id: LangId;
  name: string;
  ext: string;
  piston: string;
  version: string;
  template: string;
}> = [
  {
    id: "python",
    name: "Python",
    ext: "py",
    piston: "python",
    version: "3.10.0",
    template: `# Python worksheet\ndef main():\n    print("Hello from Ski!")\n\nif __name__ == "__main__":\n    main()\n`,
  },
  {
    id: "javascript",
    name: "Node.js",
    ext: "js",
    piston: "javascript",
    version: "18.15.0",
    template: `// Node.js worksheet\nfunction main() {\n  console.log("Hello from Ski!");\n}\n\nmain();\n`,
  },
  {
    id: "java",
    name: "Java",
    ext: "java",
    piston: "java",
    version: "15.0.2",
    template: `// Java worksheet - the class name must match the file name (Main)\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Ski!");\n    }\n}\n`,
  },
  {
    id: "cpp",
    name: "C++",
    ext: "cpp",
    piston: "c++",
    version: "10.2.0",
    template: `// C++ worksheet\n#include <iostream>\n\nint main() {\n    std::cout << "Hello from Ski!" << std::endl;\n    return 0;\n}\n`,
  },
];

interface RunResult {
  ok: boolean;
  output: string;
  time?: string;
}

const STARTER_FILES: Record<LangId, string> = Object.fromEntries(
  LANGS.map((l) => [l.id, l.template])
) as Record<LangId, string>;

export default function CodeStudio() {
  const [lang, setLang] = useState<LangId>("python");
  const [code, setCode] = useState<string>(STARTER_FILES.python);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);

  const active = LANGS.find((l) => l.id === lang) ?? LANGS[0];

  function switchLang(id: LangId) {
    setLang(id);
    setResult(null);
    setSavedMsg("");
    setCode((prev) => (prev === STARTER_FILES[lang] ? STARTER_FILES[id] : prev));
  }

  async function run() {
    if (running) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch("https://emkc.org/api/v2/piston/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: active.piston,
          version: active.version,
          files: [{ name: `Main.${active.ext}`, content: code }],
        }),
      });
      if (!res.ok) throw new Error(`Runner unavailable (${res.status})`);
      const data = (await res.json()) as {
        run?: { stdout?: string; stderr?: string; output?: string; code?: number };
        compile?: { stderr?: string };
      };
      const out =
        (data.run?.stdout ?? "") +
        (data.run?.stderr ? `\n[stderr]\n${data.run.stderr}` : "") +
        (data.compile?.stderr ? `\n[compile]\n${data.compile.stderr}` : "");
      setResult({
        ok: (data.run?.code ?? 0) === 0,
        output: out.trim() || "(no output)",
      });
    } catch (err) {
      setResult({ ok: false, output: err instanceof Error ? err.message : "Could not reach the code runner" });
    } finally {
      setRunning(false);
    }
  }

  function save(ext: string) {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ski-worksheet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setSavedMsg(`Saved as ski-worksheet.${ext}`);
    setTimeout(() => setSavedMsg(""), 2500);
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-3 flex items-center gap-2">
          <Code2 size={17} style={{ color: "var(--ski-accent)" }} />
          <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)", fontFamily: "Georgia, serif" }}>
            Ski Code Studio
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => switchLang(l.id)}
              className="rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95"
              style={
                lang === l.id
                  ? { backgroundColor: "var(--ski-accent)", color: "#fff" }
                  : { backgroundColor: "var(--ski-highlight)", color: "var(--ski-text)" }
              }
            >
              {l.name}
            </button>
          ))}
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={14}
          spellCheck={false}
          className="mt-3 w-full rounded-xl p-3 font-mono text-[13px] leading-relaxed"
          style={{
            backgroundColor: "var(--ski-bg)",
            color: "var(--ski-text)",
            border: "1px solid var(--ski-border)",
            resize: "vertical",
          }}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          <SkiButton onClick={run} disabled={running}>
            {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {running ? "Running..." : "Run code"}
          </SkiButton>
          <SkiButton variant="ghost" onClick={() => save(active.ext)}>
            <Save size={16} /> Save .{active.ext}
          </SkiButton>
          <SkiButton variant="ghost" onClick={() => { setCode(STARTER_FILES[lang]); setResult(null); }}>
            <Eraser size={16} /> Reset
          </SkiButton>
        </div>
        {savedMsg && (
          <p className="mt-2 text-xs font-semibold" style={{ color: "#1E7D46" }}>{savedMsg}</p>
        )}
      </Card>

      <Card>
        <div className="mb-2 flex items-center gap-2">
          <Terminal size={15} style={{ color: "var(--ski-accent)" }} />
          <h3 className="text-sm font-bold" style={{ color: "var(--ski-text)" }}>Output</h3>
        </div>
        {result ? (
          <div
            ref={resultRef}
            className="rounded-xl p-3 font-mono text-xs leading-relaxed"
            style={{
              backgroundColor: "var(--ski-bg)",
              color: result.ok ? "var(--ski-text)" : "#C0392B",
              whiteSpace: "pre-wrap",
              border: "1px solid var(--ski-border)",
            }}
          >
            {result.output}
          </div>
        ) : (
          <EmptyHint>Run your code to see the output here.</EmptyHint>
        )}
      </Card>
    </div>
  );
}
