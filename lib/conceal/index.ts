/**
 * Kryptos Conceal engine: local redaction before any model sees the prompt.
 * Detectors live in ./detectors, redact/restore in ./engine.
 */
import { createSession, redact, type Session } from "./engine";
import type { CipherConfig, ConcealCategory, ConcealMatch, Depth } from "./types";

export type { CipherConfig, ConcealCategory, ConcealMatch, Depth } from "./types";
export { createSession, deserializeSession, detect, redact, restore, serializeSession } from "./engine";
export type { DetectOptions, Session } from "./engine";

export type ConcealResult = {
  original: string;
  redacted: string;
  matches: ConcealMatch[];
  cipherId: string;
  cipherHashPreview: string;
};

const DEPTH_CATEGORY_BOOST: Record<Depth, ConcealCategory[]> = {
  surface: ["api_key", "private_key", "jwt", "env"],
  balanced: ["api_key", "private_key", "jwt", "env", "connection_string", "email", "ssn", "credit_card", "bank_account"],
  deep: [
    "api_key", "private_key", "jwt", "env", "connection_string", "email", "phone",
    "ssn", "credit_card", "bank_account", "ip", "custom", "company",
  ],
};

export function conceal(text: string, cipher: CipherConfig, session: Session = createSession()): ConcealResult {
  const { redacted, matches } = redact(
    text,
    {
      categories: [...cipher.categories, ...DEPTH_CATEGORY_BOOST[cipher.depth]],
      wordList: cipher.wordList,
      customPatterns: cipher.customPatterns,
    },
    session,
  );
  return { original: text, redacted, matches, cipherId: cipher.id, cipherHashPreview: hashPreview(cipher) };
}

/** Stable short preview of cipher config (not cryptographic — for UI). */
export function hashPreview(cipher: CipherConfig): string {
  const payload = JSON.stringify({
    id: cipher.id,
    depth: cipher.depth,
    categories: [...cipher.categories].sort(),
    wordList: [...cipher.wordList].map((w) => w.toLowerCase()).sort(),
    customPatterns: [...cipher.customPatterns].sort(),
  });
  return simpleHash(payload).slice(0, 16);
}

/** SHA-256 hex for commitments (browser + node). */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return simpleHash(input);
}

export function hexToBytes32(hex: string): Uint8Array {
  const clean = hex.replace(/^0x/, "").padStart(64, "0").slice(0, 64);
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function simpleHash(s: string): string {
  // FNV-1a 64-bit style expanded for demo when subtle crypto unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5 ^ 0xdeadbeef;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x01000193);
  }
  return (
    (h1 >>> 0).toString(16).padStart(8, "0") +
    (h2 >>> 0).toString(16).padStart(8, "0") +
    (Math.imul(h1, h2) >>> 0).toString(16).padStart(8, "0") +
    ((h1 ^ h2) >>> 0).toString(16).padStart(8, "0")
  );
}
