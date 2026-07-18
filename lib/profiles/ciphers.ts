import type { CipherConfig, ConcealCategory } from "@/lib/conceal";

const STORAGE_KEY = "kryptos.ciphers.v1";
const ACTIVE_KEY = "kryptos.activeCipher.v1";

/**
 * All-round AI privacy profiles — not just developers / .env files.
 * User picks what “privacy” means for their daily AI use.
 */
export const PRESET_CIPHERS: CipherConfig[] = [
  {
    id: "everyday",
    name: "Everyday",
    description:
      "Default for daily AI use: emails, phones, cards, tokens, and common personal identifiers.",
    depth: "balanced",
    categories: [
      "email",
      "phone",
      "ssn",
      "credit_card",
      "api_key",
      "jwt",
      "ip",
    ],
    wordList: [],
    customPatterns: [],
  },
  {
    id: "work",
    name: "Work & business",
    description:
      "Client and company context: PII, account IDs, keys, plus your custom project/codenames.",
    depth: "deep",
    categories: [
      "email",
      "phone",
      "ssn",
      "credit_card",
      "api_key",
      "jwt",
      "connection_string",
      "env",
      "custom",
      "company",
    ],
    wordList: [],
    customPatterns: [
      String.raw`\bCUS-\d{4,}\b`,
      String.raw`\bACCT-\d{6,}\b`,
      String.raw`\bINV-\d{4,}\b`,
    ],
  },
  {
    id: "sensitive",
    name: "Sensitive (health / legal / finance)",
    description:
      "Stricter pass for medical, legal, and financial chat — deep PII + IDs you define.",
    depth: "deep",
    categories: [
      "email",
      "phone",
      "ssn",
      "credit_card",
      "api_key",
      "jwt",
      "ip",
      "custom",
      "company",
    ],
    wordList: [],
    customPatterns: [
      String.raw`\bMRN[:\s-]?\d{5,}\b`,
      String.raw`\bCase\s*#?\s*\d{4,}\b`,
    ],
  },
  {
    id: "builder",
    name: "Builder (optional)",
    description:
      "Extra layer when pasting code/config: secrets, .env-style values, private keys, connection strings.",
    depth: "deep",
    categories: [
      "env",
      "api_key",
      "private_key",
      "jwt",
      "connection_string",
      "ip",
      "email",
    ],
    wordList: [],
    customPatterns: [],
  },
  {
    id: "custom",
    name: "Custom",
    description:
      "Privacy your way — word list, regex, and category toggles for any AI workflow.",
    depth: "balanced",
    categories: [
      "email",
      "phone",
      "api_key",
      "custom",
      "company",
    ] as ConcealCategory[],
    wordList: [],
    customPatterns: [],
  },
];

export function loadCiphers(): CipherConfig[] {
  if (typeof window === "undefined") return PRESET_CIPHERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(PRESET_CIPHERS);
    const parsed = JSON.parse(raw) as CipherConfig[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return structuredClone(PRESET_CIPHERS);
    }
    // One-time migrate away from old developer/customer-only presets
    const ids = new Set(parsed.map((c) => c.id));
    if (ids.has("developer") && !ids.has("everyday")) {
      return structuredClone(PRESET_CIPHERS);
    }
    return parsed;
  } catch {
    return structuredClone(PRESET_CIPHERS);
  }
}

export function saveCiphers(ciphers: CipherConfig[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ciphers));
}

export function getActiveCipherId(): string {
  if (typeof window === "undefined") return "everyday";
  const id = localStorage.getItem(ACTIVE_KEY);
  if (!id || id === "developer" || id === "customer") return "everyday";
  return id;
}

export function setActiveCipherId(id: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACTIVE_KEY, id);
}

export function getActiveCipher(): CipherConfig {
  const list = loadCiphers();
  const id = getActiveCipherId();
  return list.find((c) => c.id === id) ?? list[0]!;
}

export function upsertCipher(cipher: CipherConfig) {
  const list = loadCiphers();
  const idx = list.findIndex((c) => c.id === cipher.id);
  if (idx >= 0) list[idx] = cipher;
  else list.push(cipher);
  saveCiphers(list);
}

export function resetCiphers() {
  saveCiphers(structuredClone(PRESET_CIPHERS));
  setActiveCipherId("everyday");
}
