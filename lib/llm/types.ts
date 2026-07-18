export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type LlmProviderId = "mock" | "groq";

export interface LlmProvider {
  id: LlmProviderId;
  label: string;
  complete(messages: ChatMessage[]): Promise<string>;
}

export const LLM_KEY_STORAGE = "kryptos.llm.groqKey";
export const LLM_PROVIDER_STORAGE = "kryptos.llm.provider";
