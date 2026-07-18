/**
 * Client LLM layer.
 * Hackathon default: server .env keys via /api/chat (never sent to the browser).
 * Optional session key still works as override if host env is empty.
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

export type HostLlmStatus = {
  hostKeyConfigured: boolean;
  providers: LlmProviderId[];
  defaultProvider: LlmProviderId;
};

let cachedHost: HostLlmStatus | null = null;
let hostFetchAt = 0;

export async function fetchHostLlmStatus(
  force = false,
): Promise<HostLlmStatus> {
  const now = Date.now();
  if (!force && cachedHost && now - hostFetchAt < 30_000) return cachedHost;
  try {
    const res = await fetch("/api/chat", { method: "GET" });
    if (!res.ok) {
      cachedHost = {
        hostKeyConfigured: false,
        providers: [],
        defaultProvider: "xai",
      };
    } else {
      cachedHost = (await res.json()) as HostLlmStatus;
    }
  } catch {
    cachedHost = {
      hostKeyConfigured: false,
      providers: [],
      defaultProvider: "xai",
    };
  }
  hostFetchAt = now;
  return cachedHost;
}

export function getCachedHostStatus(): HostLlmStatus | null {
  return cachedHost;
}

export function loadLlmSettings(): LlmSettings {
  const runtime = getRuntimeSettings();
  if (runtime) return runtime;
  const prefs = loadPrefs();
  const host = cachedHost;
  return {
    provider: prefs.provider || host?.defaultProvider || "xai",
    model: prefs.model,
  };
}

/** True if session key OR host .env is available (after status fetch). */
export function hasLlmCredentials(settings?: LlmSettings): boolean {
  if (cachedHost?.hostKeyConfigured) return true;
  if (settings) {
    if (settings.provider === "xai") return Boolean(settings.xaiApiKey?.trim());
    if (settings.provider === "groq") return Boolean(settings.groqApiKey?.trim());
    if (settings.provider === "gemini")
      return Boolean(settings.geminiApiKey?.trim());
  }
  return hasSessionKey();
}

export function missingLlmMessage(_settings?: LlmSettings): string {
  if (cachedHost && !cachedHost.hostKeyConfigured && !hasSessionKey()) {
    return "Host API key not configured. Add XAI_API_KEY (or GROQ/GEMINI) to .env and restart npm run dev.";
  }
  return "Connecting to host model…";
}

/**
 * Chat via /api/chat. Host .env keys are used server-side — browser never sees them.
 */
export async function chatCompletion(
  messages: LlmMessage[],
  settings?: LlmSettings,
): Promise<string> {
  // Ensure we know whether host key exists
  await fetchHostLlmStatus();

  const s = settings ?? loadLlmSettings();
  const session = getRuntimeSettings();

  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages,
      provider: s.provider,
      model: s.model,
      // Only send client key if user set a session override (optional)
      apiKey: session
        ? session.provider === "xai"
          ? session.xaiApiKey
          : session.provider === "groq"
            ? session.groqApiKey
            : session.geminiApiKey
        : undefined,
    }),
  });

  const data = (await res.json()) as {
    content?: string;
    error?: string;
    hint?: string;
  };
  if (!res.ok) {
    const parts = [data.error || `Chat failed (${res.status})`];
    if (data.hint) parts.push(data.hint);
    throw new Error(parts.join(" — "));
  }
  return data.content?.trim() || "(empty response)";
}
