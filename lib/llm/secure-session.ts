/**
 * API keys: NEVER written to localStorage, sessionStorage, cookies, or disk.
 * Held only in process memory for this browser tab (module-level Map).
 * Cleared on full page reload — user re-enters key.
 */

import type { LlmProviderId, LlmSettings } from "./types";

type SessionSecrets = {
  provider: LlmProviderId;
  apiKey: string;
  model?: string;
};

/** Tab-lifetime only — not persisted. */
let secrets: SessionSecrets | null = null;

/** Non-secret prefs only (provider choice / model id — never the key). */
const PREFS_KEY = "kryptos.llm.prefs.v1";

export type LlmPrefs = {
  provider: LlmProviderId;
  model?: string;
};

export function loadPrefs(): LlmPrefs {
  if (typeof window === "undefined") return { provider: "xai" };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { provider: "xai" };
    const p = JSON.parse(raw) as LlmPrefs;
    if (p.provider !== "xai" && p.provider !== "groq" && p.provider !== "gemini") {
      return { provider: "xai" };
    }
    return { provider: p.provider, model: p.model };
  } catch {
    return { provider: "xai" };
  }
}

export function savePrefs(prefs: LlmPrefs) {
  if (typeof window === "undefined") return;
  // Explicitly strip any accidental key fields
  localStorage.setItem(
    PREFS_KEY,
    JSON.stringify({ provider: prefs.provider, model: prefs.model }),
  );
}

/** Purge any legacy localStorage blobs that may have contained keys. */
export function purgeLegacyKeyStorage() {
  if (typeof window === "undefined") return;
  const dangerous = [
    "kryptos.llm.v1",
    "kryptos.apiKey",
    "kryptos.xaiApiKey",
    "kryptos.groqApiKey",
    "kryptos.geminiApiKey",
  ];
  for (const k of dangerous) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  }
  try {
    sessionStorage.removeItem("kryptos.llm.v1");
  } catch {
    /* ignore */
  }
}

export function setSessionSecrets(input: {
  provider: LlmProviderId;
  apiKey: string;
  model?: string;
}) {
  const key = input.apiKey.trim();
  if (!key) {
    secrets = null;
    return;
  }
  secrets = {
    provider: input.provider,
    apiKey: key,
    model: input.model,
  };
  savePrefs({ provider: input.provider, model: input.model });
}

export function clearSessionSecrets() {
  secrets = null;
}

export function hasSessionKey(): boolean {
  return Boolean(secrets?.apiKey);
}

export function getSessionSecrets(): SessionSecrets | null {
  return secrets;
}

/** Build runtime settings for chat (memory key + prefs). Server env keys never exposed here. */
export function getRuntimeSettings(): LlmSettings | null {
  const prefs = loadPrefs();
  if (!secrets?.apiKey) return null;
  const base: LlmSettings = {
    provider: secrets.provider || prefs.provider,
    model: secrets.model || prefs.model,
  };
  if (base.provider === "xai") base.xaiApiKey = secrets.apiKey;
  if (base.provider === "groq") base.groqApiKey = secrets.apiKey;
  if (base.provider === "gemini") base.geminiApiKey = secrets.apiKey;
  return base;
}

export function maskKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}
