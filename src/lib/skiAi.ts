import { supabase } from "./supabase";

export interface SkiAiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const AI_ERROR_MESSAGES: Record<string, string> = {
  AI_KEY_NOT_CONFIGURED: "Ski AI isn't connected yet. Ask the app administrator to configure an AI key.",
  AI_KEY_UNSUPPORTED: "Ski AI's configured key type isn't supported. Ask the app administrator to use a Gemini or OpenAI API key.",
  AI_KEY_REJECTED: "Ski AI couldn't authenticate its key. Ask the app administrator to replace it with a valid API key.",
  AI_TEMPORARILY_UNAVAILABLE: "Ski AI is busy right now. Please try again in a few moments.",
  AI_REQUEST_FAILED: "Ski couldn't complete that request. Please try again.",
  AI_UNAVAILABLE: "Ski couldn't connect to its AI service. Check your connection and try again.",
  AUTH_REQUIRED: "Please sign in again to use Ski AI.",
};

export class SkiAiError extends Error {
  constructor(code: string) {
    super(AI_ERROR_MESSAGES[code] ?? AI_ERROR_MESSAGES.AI_REQUEST_FAILED);
    this.name = "SkiAiError";
  }
}

export async function skiAi(options: {
  prompt?: string;
  messages?: SkiAiMessage[];
  mode?: string;
  grounding?: boolean;
}): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new SkiAiError("AUTH_REQUIRED");
  }

  let res: Response;
  try {
    res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ski-ai`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        prompt: options.prompt,
        messages: options.messages,
        mode: options.mode ?? "assistant",
        grounding: options.grounding ?? true,
        unfiltered: window.localStorage.getItem("ski_unfiltered") === "1",
        location: window.localStorage.getItem("ski_location") ?? "",
      }),
    });
  } catch {
    throw new SkiAiError("AI_UNAVAILABLE");
  }

  let data: { reply?: string; error?: string; code?: string };
  try {
    data = await res.json();
  } catch {
    throw new SkiAiError("AI_REQUEST_FAILED");
  }

  if (!res.ok || data.error) {
    throw new SkiAiError(data.code ?? "AI_REQUEST_FAILED");
  }

  if (typeof data.reply !== "string" || !data.reply) {
    throw new SkiAiError("AI_REQUEST_FAILED");
  }

  return data.reply;
}

export interface ParsedAction {
  type: "task" | "reminder" | "note" | "expense" | "message" | "open" | "answer";
  payload: Record<string, string>;
}

export function parseCommand(text: string): ParsedAction | null {
  const t = text.trim();
  const lower = t.toLowerCase();

  const openMatch = lower.match(/^open (instagram|whatsapp|gemini|chatgpt|tiktok|youtube|gmail|google)\s*$/);
  if (openMatch) {
    return { type: "open", payload: { app: openMatch[1] } };
  }

  let m = lower.match(/^(?:add task|new task|task)\s*[:\-]?\s*(.+)$/);
  if (m) return { type: "task", payload: { title: m[1] } };

  m = lower.match(/^remind me to (.+?) (?:at|by|on) (.+)$/);
  if (m) return { type: "reminder", payload: { title: m[1], when: m[2] } };

  m = lower.match(/^(?:note|save note)\s*[:\-]?\s*(.+)$/);
  if (m) return { type: "note", payload: { body: m[1] } };

  m = lower.match(/^(?:log expense|add expense|expense)\s*[:\-]?\s*(.+)$/);
  if (m) return { type: "expense", payload: { detail: m[1] } };

  m = lower.match(/^(?:draft message|draft)\s*[:\-]?\s*(.+)$/);
  if (m) return { type: "message", payload: { brief: m[1] } };

  return null;
}

export function parseExpenseAmount(detail: string): { amount: number; note: string } {
  const m = detail.match(/([\d]+(?:[.,]\d{1,2})?)/);
  const amount = m ? parseFloat(m[1].replace(",", ".")) : 0;
  const note = detail.replace(/[\d]+(?:[.,]\d{1,2})?/, "").replace(/^\s*(?:of\s+|for\s+)/i, "").trim();
  return { amount, note: note || detail };
}
