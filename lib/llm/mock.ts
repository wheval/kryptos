import type { ChatMessage, LlmProvider } from "./types";

export const mockProvider: LlmProvider = {
  id: "mock",
  label: "Mock (offline demo)",
  async complete(messages: ChatMessage[]) {
    await new Promise((r) => setTimeout(r, 600));
    const last = [...messages].reverse().find((m) => m.role === "user");
    const text = last?.content ?? "";
    const hasCrypto = text.includes("[CRYPTO:");
    return [
      "**(Mock model — no API key required)**",
      "",
      hasCrypto
        ? "I received your prompt with cryptonyms in place. Sensitive values look concealed (e.g. `[CRYPTO:…]`). In production this would be Claude/GPT/etc."
        : "I received your prompt. No cryptonym markers were present — enable a stricter cipher profile if you expected concealment.",
      "",
      "Summary of what I can still see: structure and non-sensitive wording only when concealment ran correctly.",
      "",
      `Echo (first 280 chars):\n> ${text.slice(0, 280)}${text.length > 280 ? "…" : ""}`,
    ].join("\n");
  },
};
