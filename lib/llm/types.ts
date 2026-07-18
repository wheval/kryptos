export type LlmMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type LlmProviderId = "xai" | "groq" | "gemini";

export type LlmSettings = {
  provider: LlmProviderId;
  xaiApiKey?: string;
  groqApiKey?: string;
  geminiApiKey?: string;
  model?: string;
};
