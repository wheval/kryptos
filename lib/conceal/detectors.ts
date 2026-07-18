import type { Finding, FindingSeverity } from "./types";

type RawMatch = {
  kind: string;
  label: string;
  severity: FindingSeverity;
  start: number;
  end: number;
  original: string;
  cryptonym: string;
};

function pushMatches(
  text: string,
  re: RegExp,
  meta: Omit<RawMatch, "start" | "end" | "original">,
  out: RawMatch[]
) {
  const flags = re.flags.includes("g") ? re.flags : re.flags + "g";
  const r = new RegExp(re.source, flags);
  let m: RegExpExecArray | null;
  while ((m = r.exec(text)) !== null) {
    out.push({
      ...meta,
      start: m.index,
      end: m.index + m[0].length,
      original: m[0],
    });
    if (m[0].length === 0) r.lastIndex++;
  }
}

/** Detect .env style assignments and common secret material. */
export function detectEnv(text: string): RawMatch[] {
  const out: RawMatch[] = [];

  pushMatches(
    text,
    /^(?:export\s+)?([A-Z][A-Z0-9_]{1,64})\s*=\s*(["']?)([^\n"']+)\2/gm,
    {
      kind: "env",
      label: "ENV_VALUE",
      severity: "high",
      cryptonym: "[CRYPTO:ENV_VALUE]",
    },
    out
  );

  // Fix cryptonym to include key name where possible
  for (const m of out) {
    const key = m.original.match(/([A-Z][A-Z0-9_]{1,64})\s*=/)?.[1];
    if (key) {
      m.cryptonym = `[CRYPTO:ENV_${key}]`;
      m.label = `ENV_${key}`;
    }
  }

  const patterns: Array<[RegExp, string, FindingSeverity]> = [
    [/\bsk-ant-[A-Za-z0-9_\-]{10,}\b/g, "ANTHROPIC_KEY", "high"],
    [/\bsk-[A-Za-z0-9]{20,}\b/g, "API_KEY", "high"],
    [/\bghp_[A-Za-z0-9]{20,}\b/g, "GITHUB_TOKEN", "high"],
    [/\bgho_[A-Za-z0-9]{20,}\b/g, "GITHUB_TOKEN", "high"],
    [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, "SLACK_TOKEN", "high"],
    [/\bAKIA[0-9A-Z]{16}\b/g, "AWS_KEY_ID", "high"],
    [/\bAIza[0-9A-Za-z\-_]{20,}\b/g, "GOOGLE_API_KEY", "high"],
    [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, "PRIVATE_KEY", "high"],
    [/\bmongodb(?:\+srv)?:\/\/[^\s"']+/gi, "MONGO_URI", "high"],
    [/\bpostgres(?:ql)?:\/\/[^\s"']+/gi, "POSTGRES_URI", "high"],
    [/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "JWT", "medium"],
  ];

  for (const [re, label, severity] of patterns) {
    pushMatches(
      text,
      re,
      { kind: "env", label, severity, cryptonym: `[CRYPTO:${label}]` },
      out
    );
  }

  return out;
}

export function detectPii(text: string): RawMatch[] {
  const out: RawMatch[] = [];

  pushMatches(
    text,
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    { kind: "pii", label: "EMAIL", severity: "high", cryptonym: "[CRYPTO:EMAIL]" },
    out
  );

  pushMatches(
    text,
    /(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}(?!\w)/g,
    { kind: "pii", label: "PHONE", severity: "medium", cryptonym: "[CRYPTO:PHONE]" },
    out
  );

  pushMatches(
    text,
    /\b\d{3}-\d{2}-\d{4}\b/g,
    { kind: "pii", label: "SSN_LIKE", severity: "high", cryptonym: "[CRYPTO:SSN]" },
    out
  );

  pushMatches(
    text,
    /\b(?:CUS|CUST|ACCT)[-_]?\d{4,12}\b/gi,
    { kind: "pii", label: "CUSTOMER_ID", severity: "medium", cryptonym: "[CRYPTO:CUSTOMER_ID]" },
    out
  );

  return out;
}

export function detectCustom(text: string, words: string[]): RawMatch[] {
  const out: RawMatch[] = [];
  for (const word of words) {
    const w = word.trim();
    if (w.length < 2) continue;
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "gi");
    pushMatches(
      text,
      re,
      {
        kind: "custom",
        label: "CUSTOM",
        severity: "medium",
        cryptonym: `[CRYPTO:CUSTOM:${w.toUpperCase().slice(0, 24)}]`,
      },
      out
    );
  }
  return out;
}

/** Longest-first, non-overlapping resolution. */
export function resolveOverlaps(matches: RawMatch[]): Finding[] {
  const sorted = [...matches].sort((a, b) => {
    const len = b.end - b.start - (a.end - a.start);
    if (len !== 0) return len;
    return a.start - b.start;
  });

  const chosen: RawMatch[] = [];
  for (const m of sorted) {
    const overlaps = chosen.some((c) => !(m.end <= c.start || m.start >= c.end));
    if (!overlaps) chosen.push(m);
  }

  chosen.sort((a, b) => a.start - b.start);

  return chosen.map((m, i) => ({
    id: `f-${i}-${m.start}`,
    kind: m.kind,
    label: m.label,
    severity: m.severity,
    start: m.start,
    end: m.end,
    original: m.original,
    cryptonym: m.cryptonym,
  }));
}

export function applyFindings(text: string, findings: Finding[]): string {
  let out = text;
  // apply from end so indices stay valid
  const ordered = [...findings].sort((a, b) => b.start - a.start);
  for (const f of ordered) {
    out = out.slice(0, f.start) + f.cryptonym + out.slice(f.end);
  }
  return out;
}
