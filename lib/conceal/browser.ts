/**
 * Entry point bundled into extension/content/conceal.js (npm run build:extension).
 * Exposes the engine to the content script as globalThis.KryptosConceal.
 */
import { createSession, deserializeSession, redact, restore, serializeSession, type Session } from "./engine";
import type { ConcealCategory } from "./types";

const ALL: ConcealCategory[] = [
  "api_key", "jwt", "private_key", "env", "connection_string",
  "email", "phone", "ssn", "credit_card", "bank_account", "ip",
];

type Config = { enabled?: boolean; restore?: boolean; categories?: ConcealCategory[]; wordList?: string[] };

const DEFAULTS = { enabled: true, restore: true, categories: ALL, wordList: [] as string[] };

function conceal(text: string, cfg?: Config, session?: Session) {
  const config = { ...DEFAULTS, ...(cfg ?? {}) };
  if (!config.enabled) return { redacted: text, matches: 0, original: text, items: [] };
  // Old saved configs used "ssn" for IDs and had no bank_account; keep them working.
  const categories = new Set(config.categories);
  if (categories.has("ssn")) categories.add("bank_account");
  if (config.wordList.length) categories.add("company");
  const r = redact(text, { categories, wordList: config.wordList }, session);
  return {
    redacted: r.redacted,
    matches: r.matches.length,
    original: text,
    items: r.matches.map((m) => ({ category: m.category, replacement: m.replacement })),
  };
}

(globalThis as Record<string, unknown>).KryptosConceal = {
  conceal,
  restore,
  createSession,
  serializeSession,
  deserializeSession,
  DEFAULTS,
};
