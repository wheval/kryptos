import type { CipherProfile } from "./types";

/** Stable profile hash for binding vault entries to a policy version. */
export async function hashProfile(profile: CipherProfile): Promise<string> {
  const canonical = JSON.stringify({
    id: profile.id,
    detectors: [...profile.detectors].sort(),
    customWords: [...profile.customWords].map((w) => w.toLowerCase()).sort(),
    mode: profile.mode,
  });
  const data = new TextEncoder().encode(canonical);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", data);
    return bufferToHex(digest);
  }
  // Node / test fallback (not crypto-secure; fine for labels)
  return simpleHash(canonical);
}

function bufferToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function simpleHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return ("00000000" + (h >>> 0).toString(16)).slice(-8).padEnd(64, "0");
}
