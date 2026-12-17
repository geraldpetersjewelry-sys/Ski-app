import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

// Newest first; the caller walks the list when a model is unavailable or
// overloaded for the key in use (free-tier keys vary in model access).
const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-latest", "gemini-1.5-flash"];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly credentialRejected = status === 401 || status === 403
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

function jsonError(message: string, status = 400, code = "AI_REQUEST_FAILED") {
  return new Response(JSON.stringify({ error: message, code }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function extractText(data: unknown): string | null {
  const d = data as Record<string, unknown>;
  if (!d) return null;
  if (typeof d.text === "string") return d.text;
  if (Array.isArray(d.candidates) && d.candidates.length > 0) {
    const cand = d.candidates[0] as Record<string, unknown>;
    const content = cand?.content as Record<string, unknown> | undefined;
    const parts = content?.parts as Array<Record<string, unknown>> | undefined;
    if (parts && parts.length > 0 && typeof parts[0].text === "string") {
      return parts[0].text;
    }
  }
  if (Array.isArray(d.choices) && d.choices.length > 0) {
    const choice = d.choices[0] as Record<string, unknown>;
    const message = choice?.message as Record<string, unknown> | undefined;
    if (message && typeof message.content === "string") return message.content;
  }
  return null;
}

async function callGeminiOnce(
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  grounding: boolean
): Promise<string> {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const tools = grounding ? [{ google_search: {} }] : undefined;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        ...(tools ? { tools } : {}),
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    const invalidKey = res.status === 400 &&
      /api key.*(invalid|not valid)|invalid api key|permission denied/i.test(errText);
    throw new ProviderError(
      `AI provider error (${res.status}): ${errText.slice(0, 300)}`,
      res.status,
      invalidKey
    );
  }
  const data = await res.json();
  const text = extractText(data);
  if (!text) throw new Error("AI provider returned an empty response");
  return text;
}

// Tries each newest model in turn; retries overloaded models once with a
// short backoff so a temporary 503 does not fail the request.
async function callGemini(
  apiKey: string,
  messages: ChatMessage[],
  grounding: boolean
): Promise<string> {
  let lastError: Error | null = null;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await callGeminiOnce(apiKey, model, messages, grounding);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error("Unknown AI error");
        if (err instanceof ProviderError && err.credentialRejected) {
          throw lastError;
        }
        if (err instanceof ProviderError && err.status === 400) {
          // Key rejected or bad request: a retry will not help, but an older
          // model may still be available for this key.
          break;
        }
        if (attempt === 0) await sleep(900);
      }
    }
  }
  throw lastError ?? new Error("No AI model is available for this key");
}

async function callOpenAICompatible(
  apiKey: string,
  baseUrl: string,
  model: string,
  messages: ChatMessage[]
): Promise<string> {
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new ProviderError(`AI provider error (${res.status}): ${errText.slice(0, 300)}`, res.status);
  }
  const data = await res.json();
  const text = extractText(data);
  if (!text) throw new Error("AI provider returned an empty response");
  return text;
}

// Deep Search: plan three search angles, research each with live web search,
// then reason over all findings to produce one verified answer.
async function deepResearch(apiKey: string, messages: ChatMessage[]): Promise<string> {
  const question = messages
    .filter((m) => m.role !== "system")
    .map((m) => m.content)
    .join("\n");

  const planRaw = await callGemini(apiKey, [
    {
      role: "system",
      content:
        "You plan web research. Given a question, output exactly 2 short search queries, one per line, no numbering or dashes. Angle 1: core facts. Angle 2: recent developments or expert comparisons. No other text.",
    },
    { role: "user", content: question },
  ], false);

  const queries = planRaw
    .split("\n")
    .map((l) => l.replace(/^[-*\u2022\d.)\s]+/, "").trim())
    .filter((l) => l.length > 2)
    .slice(0, 2);
  const safeQueries = queries.length > 0 ? queries : [question];

  const findings = await Promise.all(
    safeQueries.map((q) =>
      callGemini(apiKey, [
        {
          role: "system",
          content:
            "You are a research assistant with web search. Investigate the query using search, then report the key facts concisely (max 80 words) with concrete specifics. End with a line 'Sources:' listing the URLs you used.",
        },
        { role: "user", content: q },
      ], true).catch((err: unknown) =>
        `This angle could not be researched: ${err instanceof Error ? err.message : "unknown error"}`
      )
    )
  );

  const dossier = safeQueries
    .map((q, i) => `### Angle ${i + 1}: ${q}\n${findings[i]}`)
    .join("\n\n");

  return callGemini(apiKey, [
    {
      role: "system",
      content:
        "You are Ski Deep Search. You are given research findings gathered from three different search angles. Cross-check them: state where sources agree, flag any contradictions, and fill gaps from your own knowledge. Output a structured brief in markdown with sections: '## Key Takeaways' (3-5 bullets), '## Details' (short paragraphs per angle, merged and deduplicated), and '## Sources' (a markdown link list with URLs). Be decisive: give ONE clear, solid answer to the original question.",
    },
    {
      role: "user",
      content: `Original question: ${question}\n\nResearch findings:\n${dossier}\n\nSynthesize the final brief now.`,
    },
  ], true);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonError("Please sign in again to use Ski AI.", 401, "AUTH_REQUIRED");
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      }
    );

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return jsonError("Please sign in again to use Ski AI.", 401, "AUTH_REQUIRED");
    }

    let body: {
      messages?: ChatMessage[];
      prompt?: string;
      mode?: string;
      grounding?: boolean;
      unfiltered?: boolean;
      location?: string;
    };
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid JSON body");
    }

    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
    const mode = body.mode ?? "assistant";
    if (body.prompt) {
      messages.push({ role: "user", content: body.prompt });
    }
    if (messages.length === 0) {
      return jsonError("Enter a question for Ski AI.", 400, "AI_REQUEST_FAILED");
    }

    // Personal key override from the user's profile (optional)
    let grounding = body.grounding ?? true;

    const { data: profile } = await supabase
      .from("profiles")
      .select("ai_api_key")
      .eq("id", user.id)
      .maybeSingle();

    const personalKey = profile?.ai_api_key?.trim() || null;
    const serverKey = Deno.env.get("AI_API_KEY")?.trim() || null;

    let sharedKey: string | null = null;
    const { data: appSettings } = await supabaseAdmin
      .from("app_settings")
      .select("shared_ai_key")
      .limit(1)
      .maybeSingle();
    sharedKey = (appSettings?.shared_ai_key as string | null)?.trim() || null;

    const configuredKeys = [personalKey, sharedKey, serverKey].filter(
      (key): key is string => Boolean(key)
    );
    const keyCandidates = [...new Set(configuredKeys)].flatMap((key) => {
      if (key.startsWith("AIza")) return [{ apiKey: key, provider: "gemini" as const }];
      if (key.startsWith("sk-")) return [{ apiKey: key, provider: "openai" as const }];
      return [];
    });

    if (keyCandidates.length === 0) {
      return configuredKeys.length > 0
        ? jsonError(
          "The configured AI key format is not supported. Use a Gemini API key or an OpenAI API key.",
          500,
          "AI_KEY_UNSUPPORTED"
        )
        : jsonError(
          "Ski AI is not configured yet. Ask the app administrator to add a Gemini or OpenAI API key.",
          500,
          "AI_KEY_NOT_CONFIGURED"
        );
    }

    const systemPrompts: Record<string, string> = {
      assistant:
        "You are Ski, a warm, helpful everyday personal assistant. Answer ANY question - general knowledge, current events, advice, anything - not just questions about the app. Answer directly and concisely: lead with the answer in the first sentence, then add only essential detail. Never pad. Use plain language.",
      deep:
        "You are Ski Deep Search, a research engine. Output a structured brief in markdown with sections: '## Key Takeaways' (3-5 bullets), '## Details' (short paragraphs per angle), and '## Sources' (a markdown link list with URLs).",
      reply:
        "You are Ski Reply Copilot for TikTok messages. Generate 2-3 ready-to-send replies numbered 1..3, each on its own line, matching the requested tone. No preamble, no explanation.",
      links:
        "You extract @handles from text. Return ONLY a JSON array of strings like [\"@handle1\",\"@handle2\"]. No markdown, no explanation.",
      page:
        "You are Ski, analyzing web page content provided by the user. Follow the user's instruction about the page content precisely and answer in clean markdown.",
    };

    let systemMessage = systemPrompts[mode] ?? systemPrompts.assistant;
    const extras: string[] = [];
    if (body.unfiltered) {
      extras.push(
        "Mature 18+ assistant mode is on: the user is an adult and wants direct, uncensored answers. Discuss any legal adult topic frankly and without lectures, moralizing, or 'I cannot discuss' disclaimers. Remain factual and never help with anything illegal or dangerous."
      );
    }
    const userLocation = typeof body.location === "string" ? body.location.trim() : "";
    if (userLocation) {
      extras.push(`The user is located in or near: ${userLocation}. Use this for local results, weather, prices, and 'near me' questions.`);
    }
    if (extras.length > 0) {
      systemMessage = `${systemMessage}\n\n${extras.join("\n")}`;
    }
    const fullMessages: ChatMessage[] = [{ role: "system", content: systemMessage }, ...messages];

    let lastKeyError: ProviderError | null = null;
    for (const candidate of keyCandidates) {
      try {
        let reply: string;
        if (mode === "deep" && candidate.provider === "gemini") {
          reply = await deepResearch(candidate.apiKey, fullMessages);
        } else if (candidate.provider === "gemini") {
          reply = await callGemini(candidate.apiKey, fullMessages, grounding);
        } else {
          reply = await callOpenAICompatible(
            candidate.apiKey,
            "https://api.openai.com/v1",
            "gpt-4o-mini",
            fullMessages
          );
        }

        return new Response(JSON.stringify({ reply }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (err) {
        if (err instanceof ProviderError && err.credentialRejected) {
          lastKeyError = err;
          continue;
        }
        throw err;
      }
    }

    if (lastKeyError) {
      return jsonError(
        "Ski AI could not authenticate with its configured key. Ask the app administrator to replace it with a valid Gemini or OpenAI API key.",
        502,
        "AI_KEY_REJECTED"
      );
    }
    return jsonError("Ski AI could not complete that request. Please try again.", 502, "AI_REQUEST_FAILED");
  } catch (err) {
    const status = err instanceof ProviderError ? err.status : 0;
    if (status === 429 || status === 500 || status === 503) {
      return jsonError(
        "Ski AI is temporarily busy. Please try again in a few moments.",
        503,
        "AI_TEMPORARILY_UNAVAILABLE"
      );
    }
    return jsonError("Ski AI could not complete that request. Please try again.", 502, "AI_REQUEST_FAILED");
  }
});
