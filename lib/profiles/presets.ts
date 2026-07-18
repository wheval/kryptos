import type { CipherProfile } from "./types";

export const PRESET_PROFILES: CipherProfile[] = [
  {
    id: "developer",
    name: "Developer",
    description: "Protect .env files, API keys, tokens, PEM blocks, connection strings.",
    detectors: ["env", "pii"],
    customWords: [],
    mode: "review",
  },
  {
    id: "customer",
    name: "Customer",
    description: "Protect emails, phones, and common customer identifiers.",
    detectors: ["pii", "custom"],
    customWords: [],
    mode: "review",
  },
  {
    id: "custom",
    name: "Custom",
    description: "Your word list + optional env/PII detectors.",
    detectors: ["custom", "env", "pii"],
    customWords: ["AcmeCorp", "ProjectNightshade"],
    mode: "review",
  },
];

export function getPreset(id: string): CipherProfile {
  return PRESET_PROFILES.find((p) => p.id === id) ?? PRESET_PROFILES[0];
}
