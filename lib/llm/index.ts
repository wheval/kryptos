/**
 * Client LLM layer.
 * API keys: only via secure-session (memory). Prefer /api/chat proxy so keys
 * are not sent to third parties from the browser when using server env.
 */

import {
  getRuntimeSettings,
  hasSessionKey,
  loadPrefs,
} from "./secure-session";
import type { LlmMessage, LlmProviderId, LlmSettings } from "./types";

export type { LlmMessage, LlmProviderId, LlmSettings };
export {
  clearSessionSecrets,
  getRuntimeSettings,
  getSessionSecrets,
  hasSessionKey,
  loadPrefs,
  maskKey,
  purgeLegacyKeyStorage,
  savePrefs,
  setSessionSecrets,
} from "./secure-session";

export function loadLlmSettings(): LlmSettings {
  const runtime = getRuntimeSettings();
  if (runtime) return runtime;
  const prefs = loadPrefs();
  return { provider: prefs.provider, model: prefs.model };
}

export function hasLlmCredentials(settings?: LlmSettings): boolean {
  if (settings) {
    if (settings.provider === "xai") return Boolean(settings.xaiApiKey?.trim());
    if (settings.provider === "groq") return Boolean(settings.groqApiKey?.trim());
    if (settings.provider === "gemini")
      return Boolean(settings.geminiApiKey?.trim());
  }
  return hasSessionKey();
}

export function missingLlmMessage(settings?: LlmSettings): string {
  const s = settings ?? loadLlmSettings();
  if (s.provider === "xai") {
    return "Enter your xAI Grok API key (session only — never saved to disk).";
  }
  if (s.provider === "groq") {
    return "Enter your Groq API key (session only — never saved to disk).";
  }
  return "Enter your Gemini API key (session only — never saved to disk).";
}

/**
 * Chat via server proxy. Key is sent only in this HTTPS request body to our
 * own /api/chat (not stored). Prefer server env XAI_API_KEY etc. when set.
 */
export async function chatCompletion(
  messages: LlmMessage[],
  settings?: LlmSettings,
): Promise<string> {
  const s = settings ?? getRuntimeSettings();
  if (!s || !hasLlmCredentials(s)) {
    throw new Error(missingLlmMessage(s ?? undefined));
  }

  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages,
      provider: s.provider,
      model: s.model,
      // One-shot for this request only — API route must not log/store
      apiKey:
        s.provider === "xai"
          ? s.xaiApiKey
          : s.provider === "groq"
            ? s.groqApiKey
            : s.geminiApiKey,
    }),
  });

  const data = (await res.json()) as { content?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Chat failed (${res.status})`);
  }
  return data.content?.trim() || "(empty response)";
}
