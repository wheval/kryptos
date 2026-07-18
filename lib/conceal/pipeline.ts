import type { CipherProfile } from "@/lib/profiles/types";
import { hashProfile } from "@/lib/profiles/hash";
import {
  applyFindings,
  detectCustom,
  detectEnv,
  detectPii,
  resolveOverlaps,
} from "./detectors";
import type { ConcealResult } from "./types";

export async function conceal(
  input: string,
  profile: CipherProfile
): Promise<ConcealResult> {
  const original = input.normalize("NFC").replace(/\r\n/g, "\n");
  const raw = [];

  if (profile.detectors.includes("env")) raw.push(...detectEnv(original));
  if (profile.detectors.includes("pii")) raw.push(...detectPii(original));
  if (profile.detectors.includes("custom")) {
    raw.push(...detectCustom(original, profile.customWords));
  }

  const findings = resolveOverlaps(raw);
  const cleaned = applyFindings(original, findings);
  const profileHash = await hashProfile(profile);

  return {
    cleaned,
    findings,
    profileId: profile.id,
    profileHash,
    original,
  };
}

/** True if note still contains high-severity material after conceal. */
export function hasHighFindings(result: ConcealResult): boolean {
  return result.findings.some((f) => f.severity === "high");
}
