import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type Body = {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  provider?: "xai" | "groq" | "gemini";
  model?: string;
  /** Ephemeral — never persist or log */
  apiKey?: string;
};

function resolveKey(
  provider: string,
  clientKey?: string,
): string | undefined {
  const fromClient = clientKey?.trim();
  if (fromClient) return fromClient;
  if (provider === "xai") return process.env.XAI_API_KEY?.trim();
  if (provider === "groq") return process.env.GROQ_API_KEY?.trim();
  if (provider === "gemini") return process.env.GEMINI_API_KEY?.trim();
  return undefined;
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const provider = body.provider || "xai";
  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages required" }, { status: 400 });
  }

  const apiKey = resolveKey(provider, body.apiKey);
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "No API key. Enter a session key in Settings, or set XAI_API_KEY / GROQ_API_KEY / GEMINI_API_KEY on the server.",
      },
      { status: 401 },
    );
  }

  try {
    let content: string;
    if (provider === "xai") {
      content = await callOpenAiCompat(
        "https://api.x.ai/v1/chat/completions",
        apiKey,
        body.model || "grok-4-1-fast-non-reasoning",
        messages,
      );
    } else if (provider === "groq") {
      content = await callOpenAiCompat(
        "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        body.model || "llama-3.3-70b-versatile",
        messages,
      );
    } else {
      content = await callGemini(apiKey, body.model || "gemini-2.0-flash", messages);
    }
    return NextResponse.json({ content });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Never echo the API key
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
    throw new Error(`${url.includes("x.ai") ? "xAI" : "Groq"} ${res.status}: ${t.slice(0, 200)}`);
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
    data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ||
    ""
  );
}
