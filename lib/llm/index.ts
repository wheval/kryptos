import { createGroqProvider } from "./groq";
import { mockProvider } from "./mock";
import type { LlmProvider, LlmProviderId } from "./types";
import { LLM_KEY_STORAGE, LLM_PROVIDER_STORAGE } from "./types";

export type { ChatMessage, LlmProvider, LlmProviderId } from "./types";
export { LLM_KEY_STORAGE, LLM_PROVIDER_STORAGE } from "./types";

export function getProvider(id: LlmProviderId, groqKey?: string): LlmProvider {
  if (id === "groq") return createGroqProvider(groqKey ?? "");
  return mockProvider;
}

export function loadLlmSettings(): { provider: LlmProviderId; groqKey: string } {
  if (typeof window === "undefined") {
    return { provider: "mock", groqKey: "" };
  }
  const provider = (localStorage.getItem(LLM_PROVIDER_STORAGE) as LlmProviderId) || "mock";
  const groqKey = localStorage.getItem(LLM_KEY_STORAGE) || "";
  return { provider, groqKey };
}

export function saveLlmSettings(provider: LlmProviderId, groqKey: string) {
  localStorage.setItem(LLM_PROVIDER_STORAGE, provider);
  localStorage.setItem(LLM_KEY_STORAGE, groqKey);
}
