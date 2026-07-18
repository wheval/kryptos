import type { ChatMessage, LlmProvider } from "./types";

export function createGroqProvider(apiKey: string): LlmProvider {
  return {
    id: "groq",
    label: "Groq",
    async complete(messages: ChatMessage[]) {
      if (!apiKey) throw new Error("Groq API key missing. Add it in Settings or use Mock.");
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages,
          temperature: 0.4,
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Groq error ${res.status}: ${body.slice(0, 200)}`);
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content ?? "(empty response)";
    },
  };
}
