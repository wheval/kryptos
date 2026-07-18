import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type Provider = "xai" | "groq" | "gemini";

type Body = {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  provider?: Provider;
  model?: string;
  /** Optional guest override — server .env is preferred for hackathon */
  apiKey?: string;
};

function envKey(provider: Provider): string | undefined {
  if (provider === "xai") return process.env.XAI_API_KEY?.trim();
  if (provider === "groq") return process.env.GROQ_API_KEY?.trim();
  if (provider === "gemini") return process.env.GEMINI_API_KEY?.trim();
  return undefined;
}

/** Prefer server env (host key). Client key only if env missing. */
function resolveKey(provider: Provider, clientKey?: string): string | undefined {
  return envKey(provider) || clientKey?.trim() || undefined;
}

function defaultProvider(): Provider {
  const pref = (process.env.LLM_PROVIDER || "xai").toLowerCase() as Provider;
  if (pref === "xai" || pref === "groq" || pref === "gemini") {
    if (envKey(pref)) return pref;
  }
  if (envKey("xai")) return "xai";
  if (envKey("groq")) return "groq";
  if (envKey("gemini")) return "gemini";
  return "xai";
}

function defaultModel(provider: Provider): string {
  if (provider === "xai") {
    return process.env.XAI_MODEL?.trim() || "grok-4-1-fast-non-reasoning";
  }
  if (provider === "groq") {
    return process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  }
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
}

function serverStatus() {
  const providers = (["xai", "groq", "gemini"] as Provider[]).filter((p) =>
    Boolean(envKey(p)),
  );
  return {
    hostKeyConfigured: providers.length > 0,
    providers,
    defaultProvider: defaultProvider(),
  };
}

/** Lightweight status — never returns secret values */
export async function GET() {
  return NextResponse.json(serverStatus());
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages required" }, { status: 400 });
  }

  let provider: Provider =
    body.provider === "xai" || body.provider === "groq" || body.provider === "gemini"
      ? body.provider
      : defaultProvider();

  // If requested provider has no key, fall back to any configured host key
  if (!resolveKey(provider, body.apiKey)) {
    provider = defaultProvider();
  }

  const apiKey = resolveKey(provider, body.apiKey);
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "No host API key. Set XAI_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY in the project .env and restart the server.",
      },
      { status: 401 },
    );
  }

  const model = body.model?.trim() || defaultModel(provider);

  try {
    let content: string;
    if (provider === "xai") {
      content = await callOpenAiCompat(
        "https://api.x.ai/v1/chat/completions",
        apiKey,
        model,
        messages,
      );
    } else if (provider === "groq") {
      content = await callOpenAiCompat(
        "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        model,
        messages,
      );
    } else {
      content = await callGemini(apiKey, model, messages);
    }
    return NextResponse.json({ content, provider, usedHostKey: Boolean(envKey(provider)) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: msg.replace(/Bearer\s+\S+/gi, "Bearer [redacted]") },
      { status: 502 },
    );
  }
}

async function callOpenAiCompat(
  url: string,
  apiKey: string,
  model: string,
  messages: Body["messages"],
): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, temperature: 0.4 }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(
      `${url.includes("x.ai") ? "xAI" : "Groq"} ${res.status}: ${t.slice(0, 200)}`,
    );
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content?.trim() || "";
}

async function callGemini(
  apiKey: string,
  model: string,
  messages: Body["messages"],
): Promise<string> {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: system ? { parts: [{ text: system }] } : undefined,
      contents,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gemini ${res.status}: ${t.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return (
    data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") || ""
  );
}
