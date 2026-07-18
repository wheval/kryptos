import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type Provider = "xai" | "groq" | "gemini";

type Body = {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  provider?: Provider;
  model?: string;
  apiKey?: string;
};

function envKey(provider: Provider): string | undefined {
  if (provider === "xai") return process.env.XAI_API_KEY?.trim();
  if (provider === "groq") return process.env.GROQ_API_KEY?.trim();
  if (provider === "gemini") return process.env.GEMINI_API_KEY?.trim();
  return undefined;
}

function resolveKey(provider: Provider, clientKey?: string): string | undefined {
  // Host .env always preferred for hackathon
  return envKey(provider) || clientKey?.trim() || undefined;
}

function defaultProvider(): Provider {
  const pref = (process.env.LLM_PROVIDER || "xai").toLowerCase() as Provider;
  if (
    (pref === "xai" || pref === "groq" || pref === "gemini") &&
    envKey(pref)
  ) {
    return pref;
  }
  // Prefer non-Gemini free tiers first — Gemini free RPM is very tight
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
  // Stable free-tier friendly model (2.0-flash often hits stricter quotas)
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash-lite";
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
    body.provider === "xai" ||
    body.provider === "groq" ||
    body.provider === "gemini"
      ? body.provider
      : defaultProvider();

  if (!resolveKey(provider, body.apiKey)) {
    provider = defaultProvider();
  }

  const apiKey = resolveKey(provider, body.apiKey);
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "No host API key. Set XAI_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY in .env and restart.",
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
    return NextResponse.json({
      content,
      provider,
      model,
      usedHostKey: Boolean(envKey(provider)),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const status = /429|rate|quota|RESOURCE_EXHAUSTED/i.test(msg) ? 429 : 502;
    return NextResponse.json(
      {
        error: msg.replace(/Bearer\s+\S+/gi, "Bearer [redacted]"),
        provider,
        model,
        hint:
          status === 429
            ? "Gemini free tier limits are per-minute AND per-day, and AI Studio 'requests' often only count web chat — not all API generateContent calls. Switch LLM_PROVIDER=xai or groq, or wait 60s and use gemini-2.0-flash-lite."
            : undefined,
      },
      { status },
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
      `${url.includes("x.ai") ? "xAI" : "Groq"} ${res.status}: ${t.slice(0, 280)}`,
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
  // Flatten system into first user turn if needed — some free models are picky
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n")
    .trim();

  const turns = messages.filter((m) => m.role !== "system");
  const contents = turns.map((m, i) => {
    let text = m.content;
    if (i === 0 && system && m.role === "user") {
      text = `${system}\n\n---\n\n${m.content}`;
    }
    return {
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text }],
    };
  });

  // Prefer header key (not query) — cleaner logs and fewer proxy issues
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({ contents }),
  });

  const raw = await res.text();
  if (!res.ok) {
    // Surface Gemini error body (quota type is in JSON)
    let detail = raw.slice(0, 400);
    try {
      const j = JSON.parse(raw) as {
        error?: { message?: string; status?: string };
      };
      detail = j.error?.message || j.error?.status || detail;
    } catch {
      /* keep text */
    }
    throw new Error(`Gemini ${res.status}: ${detail}`);
  }

  const data = JSON.parse(raw) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return (
    data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ||
    ""
  );
}
