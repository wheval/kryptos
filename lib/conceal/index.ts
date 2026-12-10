/**
 * Kryptos Conceal engine — local redaction before any model sees the prompt.
 * Rules-based for hackathon reliability (no Ollama required).
 */

export type ConcealCategory =
  | "env"
  | "api_key"
  | "private_key"
  | "email"
  | "phone"
  | "ssn"
  | "credit_card"
  | "ip"
  | "jwt"
  | "connection_string"
  | "custom"
  | "company";

export type ConcealMatch = {
  category: ConcealCategory;
  original: string;
  replacement: string;
  start: number;
  end: number;
};

export type ConcealResult = {
  original: string;
  redacted: string;
  matches: ConcealMatch[];
  cipherId: string;
  cipherHashPreview: string;
};

export type Depth = "surface" | "balanced" | "deep";

export type CipherConfig = {
  id: string;
  name: string;
  description: string;
  depth: Depth;
  categories: ConcealCategory[];
  /** Always-redact words / phrases (case-insensitive) */
  wordList: string[];
  /** Optional custom regex sources */
  customPatterns: string[];
};

type Rule = {
  category: ConcealCategory;
  pattern: RegExp;
  label: string;
};

const RULES: Rule[] = [
  {
    category: "env",
    // KEY=value dotenv lines (value side)
    pattern:
      /\b([A-Z][A-Z0-9_]{1,64})\s*=\s*(['"]?)([^\s#'"]{4,})\2/g,
    label: "ENV_VALUE",
  },
  {
    category: "api_key",
    pattern:
      /\b(sk-[a-zA-Z0-9_-]{16,}|sk-ant-[a-zA-Z0-9_-]{16,}|sk-proj-[a-zA-Z0-9_-]{16,}|ghp_[a-zA-Z0-9]{20,}|gho_[a-zA-Z0-9]{20,}|xox[baprs]-[a-zA-Z0-9-]{10,}|AKIA[0-9A-Z]{16})\b/g,
    label: "API_KEY",
  },
  {
    category: "jwt",
    pattern: /\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\b/g,
    label: "JWT",
  },
  {
    category: "private_key",
    pattern:
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
    label: "PRIVATE_KEY",
  },
  {
    category: "connection_string",
    pattern:
      /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s'"]+/gi,
    label: "CONNECTION_STRING",
  },
  {
    category: "email",
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    label: "EMAIL",
  },
  {
    category: "phone",
    pattern:
      /(?<![\w+])(?:\+\d{1,3}(?:[-.\s]?\(?\d{2,4}\)?){2,4}|0[789][01]\d[-.\s]?\d{3}[-.\s]?\d{4}|(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})(?!\w)/g,
    label: "PHONE",
  },
  {
    category: "ssn",
    pattern: /\b\d{3}-\d{2}-\d{4}\b/g,
    label: "SSN",
  },
  {
    category: "credit_card",
    pattern: /\b(?:\d[ -]*?){13,19}\b/g,
    label: "CARD",
  },
  {
    category: "ip",
    pattern:
      /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g,
    label: "IP",
  },
];

const DEPTH_CATEGORY_BOOST: Record<Depth, ConcealCategory[]> = {
  surface: ["api_key", "private_key", "jwt", "env"],
  balanced: [
    "api_key",
    "private_key",
    "jwt",
    "env",
    "connection_string",
    "email",
    "ssn",
    "credit_card",
  ],
  deep: [
    "api_key",
    "private_key",
    "jwt",
    "env",
    "connection_string",
    "email",
    "phone",
    "ssn",
    "credit_card",
    "ip",
    "custom",
    "company",
  ],
};

function isLikelyFalseCard(s: string): boolean {
  const digits = s.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return true;
  // Luhn check
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i]!, 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 !== 0;
}

export function conceal(text: string, cipher: CipherConfig): ConcealResult {
  const enabled = new Set([
    ...cipher.categories,
    ...DEPTH_CATEGORY_BOOST[cipher.depth],
  ]);

  type Hit = { start: number; end: number; category: ConcealCategory; label: string };
  const hits: Hit[] = [];

  for (const rule of RULES) {
    if (!enabled.has(rule.category)) continue;
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const original = m[0];
      if (rule.category === "credit_card" && isLikelyFalseCard(original)) continue;
      // For env KEY=value, prefer masking only the value when groups exist
      if (rule.category === "env" && m.length >= 4) {
        const full = m[0];
        const key = m[1] ?? "KEY";
        const quote = m[2] ?? "";
        const value = m[3] ?? "";
        const valueStart = m.index + full.indexOf(value);
        hits.push({
          start: valueStart,
          end: valueStart + value.length,
          category: "env",
          label: key,
        });
        // also mark keys that look like secrets entirely
        if (/SECRET|TOKEN|PASSWORD|PASS|KEY|PRIVATE/i.test(key)) {
          hits.push({
            start: m.index,
            end: m.index + full.length,
            category: "env",
            label: key,
          });
        }
        continue;
      }
      hits.push({
        start: m.index,
        end: m.index + original.length,
        category: rule.category,
        label: rule.label,
      });
    }
  }

  // Custom regexes
  if (enabled.has("custom")) {
    for (const src of cipher.customPatterns) {
      try {
        const re = new RegExp(src, "gi");
        let m: RegExpExecArray | null;
        while ((m = re.exec(text)) !== null) {
          hits.push({
            start: m.index,
            end: m.index + m[0].length,
            category: "custom",
            label: "CUSTOM",
          });
        }
      } catch {
        // ignore bad user regex
      }
    }
  }

  // Word list
  for (const word of cipher.wordList) {
    const w = word.trim();
    if (!w) continue;
    const re = new RegExp(
      `\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "gi",
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      hits.push({
        start: m.index,
        end: m.index + m[0].length,
        category: "company",
        label: "WORDLIST",
      });
    }
  }

  // Resolve overlaps — keep longer / earlier
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const selected: Hit[] = [];
  let cursor = 0;
  for (const h of hits) {
    if (h.start < cursor) continue;
    selected.push(h);
    cursor = h.end;
  }

  const matches: ConcealMatch[] = [];
  let redacted = "";
  let last = 0;
  const counters: Partial<Record<ConcealCategory, number>> = {};

  for (const h of selected) {
    redacted += text.slice(last, h.start);
    const n = (counters[h.category] ?? 0) + 1;
    counters[h.category] = n;
    const replacement = `[KRYPTOS:${h.label}_${n}]`;
    matches.push({
      category: h.category,
      original: text.slice(h.start, h.end),
      replacement,
      start: h.start,
      end: h.end,
    });
    redacted += replacement;
    last = h.end;
  }
  redacted += text.slice(last);

  return {
    original: text,
    redacted,
    matches,
    cipherId: cipher.id,
    cipherHashPreview: hashPreview(cipher),
  };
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
