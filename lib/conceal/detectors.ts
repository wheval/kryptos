/**
 * Detectors: each one finds spans of a single kind of sensitive value.
 *
 * A detector returns the exact span to hide. Where a value sits inside
 * useful context (a database URL, a `KEY=value` line), only the secret part is
 * hidden so the model can still help with the rest.
 */
import type { ConcealCategory } from "./types";

export type Span = { start: number; end: number; label: string; category: ConcealCategory };
export type Detector = {
  category: ConcealCategory;
  find: (text: string) => Span[];
};

/** Collect regex matches; `group` picks which capture group is the secret. */
function scan(
  text: string,
  re: RegExp,
  category: ConcealCategory,
  label: string,
  opts: { group?: number; keep?: (m: RegExpExecArray, value: string) => boolean } = {},
): Span[] {
  const out: Span[] = [];
  const rx = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  let m: RegExpExecArray | null;
  while ((m = rx.exec(text)) !== null) {
    if (m[0] === "") {
      rx.lastIndex++;
      continue;
    }
    const g = opts.group ?? 0;
    const value = m[g];
    if (!value) continue;
    if (opts.keep && !opts.keep(m, value)) {
      rx.lastIndex = m.index + 1; // a rejected match must not hide one that starts inside it
      continue;
    }
    const offset = g === 0 ? 0 : m[0].indexOf(value, groupOffsetHint(m, g));
    const start = m.index + Math.max(0, offset);
    out.push({ start, end: start + value.length, label, category });
  }
  return out;
}

/** Start searching for group g after the text of earlier groups, so a repeated substring isn't picked up too early. */
function groupOffsetHint(m: RegExpExecArray, g: number): number {
  let hint = 0;
  for (let i = 1; i < g; i++) {
    const s = m[i];
    if (s) {
      const at = m[0].indexOf(s, hint);
      if (at >= 0) hint = at + s.length;
    }
  }
  return hint;
}

// Characters that may continue a token; used for token boundaries.
const B = "(?<![A-Za-z0-9_\\-])";
const E = "(?![A-Za-z0-9_\\-])";

/** Known key formats, with their vendor prefixes. */
const KEY_PATTERNS: RegExp[] = [
  /sk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{32,}/, // Anthropic
  /sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/, // OpenAI
  /gh[pousr]_[A-Za-z0-9]{36,}/, // GitHub classic
  /github_pat_[A-Za-z0-9_]{50,}/, // GitHub fine-grained
  /glpat-[A-Za-z0-9_-]{20,}/, // GitLab
  /(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/, // Stripe, Paystack
  /FLWSECK(?:_TEST)?-[a-f0-9]{32}-X/, // Flutterwave
  /AIza[0-9A-Za-z_-]{35}/, // Google
  /xox[abposr]-[A-Za-z0-9-]{10,}/, // Slack
  /(?:AKIA|ASIA)[0-9A-Z]{16}/, // AWS access key id
  /SG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}/, // SendGrid
  /npm_[A-Za-z0-9]{36}/, // npm
  /hf_[A-Za-z]{34}/, // Hugging Face
  /SK[0-9a-fA-F]{32}/, // Twilio
];
const KEY_RE = new RegExp(`${B}(?:${KEY_PATTERNS.map((r) => r.source).join("|")})${E}`, "g");

const apiKeys: Detector = {
  category: "api_key",
  find: (t) => [
    ...scan(t, KEY_RE, "api_key", "API_KEY"),
    // Authorization: Bearer <opaque token>
    ...scan(t, /\bBearer\s+([A-Za-z0-9._~+/-]{20,}=*)/g, "api_key", "TOKEN", { group: 1 }),
  ],
};

const jwt: Detector = {
  category: "jwt",
  find: (t) =>
    scan(t, /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "jwt", "JWT"),
};

const privateKey: Detector = {
  category: "private_key",
  find: (t) =>
    scan(
      t,
      /-----BEGIN ((?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?)-----[\s\S]*?-----END \1-----/g,
      "private_key",
      "PRIVATE_KEY",
    ),
};

/** scheme://user:password@host → hide the password, keep the host for debugging. */
const credentialUrl: Detector = {
  category: "connection_string",
  find: (t) =>
    scan(t, /\b[a-z][a-z0-9+.-]*:\/\/([^\s:/@'"`]*):([^\s@'"`/]+)@[^\s'"`]+/gi, "connection_string", "PASSWORD", {
      group: 2,
    }),
};

// ----- secret assignments: KEY=value, "key": "value", key: value -----

const SENSITIVE_KEY =
  /(pass(word|wd|phrase|code)?|pwd|secret|token|api[-_]?key|access[-_]?key|private[-_]?key|credential|signing|auth[-_]?key|session[-_]?key|encryption[-_]?key|client[-_]?secret)/i;
const NOT_SECRET_KEY = /(_type|_url|_uri|_path|_file|_name|_id|_header|_expires?|_ttl|_length|_count|_algo(rithm)?)$/i;

/** True when the value is a reference or placeholder, not a literal secret. */
function isReference(v: string): boolean {
  return (
    /^(process\.env|import\.meta\.env|os\.environ|env\(|getenv|\$\{|\$[A-Z_]|<|\{\{|%\(|\[KRYPTOS:)/i.test(v) ||
    /^(null|undefined|true|false|none|nil|""|''|changeme|xxx+|\*+|your[-_ ].*|example.*|placeholder.*)$/i.test(v)
  );
}

/** Rough check that a value looks generated rather than an ordinary word. */
function looksSecret(v: string, keyIsPassword: boolean): boolean {
  if (v.length < 6) return keyIsPassword && v.length >= 4;
  if (/^[A-Za-z]+$/.test(v)) return keyIsPassword; // plain words only count for passwords
  if (/^\d{1,5}$/.test(v)) return false; // ports, small numbers
  return true;
}

const ASSIGN_RE =
  /(["']?)([A-Za-z_][A-Za-z0-9_.-]{1,64})\1\s*(?::|=|:=|=>)\s*(["'`]?)([^\s"'`,;}{)]{4,})\3/g;

const secretAssignment: Detector = {
  category: "env",
  find: (t) => {
    const spans = scan(t, ASSIGN_RE, "env", "SECRET", {
      group: 4,
      keep: (m, value) => {
        const key = m[2]!;
        if (!SENSITIVE_KEY.test(key) || NOT_SECRET_KEY.test(key)) return false;
        if (isReference(value)) return false;
        return looksSecret(value, /pass|pwd/i.test(key));
      },
    });
    // Password fields: the value may contain any symbol, so read up to whitespace or a tag.
    spans.push(
      ...scan(t, /\b(?:pass(?:word|wd|phrase|code)?|pwd)\b\s*(?::|=|\bis\b)\s*["'`]?([^\s<"'`]{4,}?)["'`]?(?=[.,;]?(?:\s|<|$))/gi, "env", "SECRET", {
        group: 1,
        keep: (_m, v) => !isReference(v) && !/^(required|optional|reset|protected|manager|field|hash)$/i.test(v),
      }),
    );
    // Plain language: "my wifi password is hunter2!"
    spans.push(
      ...scan(t, /\b(?:password|passcode|passphrase|pin)\s+(?:is|=)\s+["'`]?([^\s"'`]{4,}?)["'`]?(?=[\s.,;!?]*(?:\s|$))/gi, "env", "SECRET", {
        group: 1,
        keep: (_m, v) => !isReference(v),
      }),
    );
    return spans;
  },
};

const email: Detector = {
  category: "email",
  find: (t) =>
    scan(t, /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}(?![\p{L}\p{N}])/gu, "email", "EMAIL"),
};

const PHONE_RE = new RegExp(
  "(?<![\\w+.\\-/])(?:" +
    [
      // International: +234 803 123 4567, +44 20 7946 0958
      String.raw`\+\d{1,3}(?:[-.\s]?\(?\d{1,4}\)?){2,5}`,
      // Nigerian local: 0803 123 4567, 08031234567
      String.raw`0[789][01]\d[-.\s]?\d{3}[-.\s]?\d{4}`,
      // North American: (555) 123-4567, 555-123-4567. The area code can't start with 0 or 1,
      // which also keeps Unix timestamps out.
      String.raw`(?:1[-.\s]?)?(?:\([2-9]\d{2}\)\s?|[2-9]\d{2}[-.\s])\d{3}[-.\s]\d{4}`,
    ].join("|") +
    ")(?![\\w.\\-/]?\\d)",
  "g",
);

/** Any number-like run right after a phone label: "Tel: 0629 48522154", "call (059)-6223223". */
const LABELLED_PHONE_RE =
  /\b(?:phone|tel|telephone|mobile|cell|call|fax|whatsapp|contact|reach me)\b(?:\s*(?:no\.?|number|#|on|at))?[\s:.-]{0,4}((?:\+|\(|0)[\d().\s-]{6,20}\d)/gi;

const phone: Detector = {
  category: "phone",
  find: (t) => [
    ...scan(t, PHONE_RE, "phone", "PHONE", { keep: (_m, v) => v.replace(/\D/g, "").length >= 10 }),
    ...scan(t, LABELLED_PHONE_RE, "phone", "PHONE", {
      group: 1,
      keep: (_m, v) => {
        const n = v.replace(/\D/g, "").length;
        return n >= 8 && n <= 15;
      },
    }),
  ],
};

function luhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/** Card networks by number prefix and the lengths they issue. */
function plausibleCard(d: string): boolean {
  const n = d.length;
  if (/^4/.test(d)) return n === 13 || n === 16 || n === 19; // Visa
  if (/^(5[1-5]|2(2[2-9][1-9]|2[3-9]|[3-6]|7[01]|720))/.test(d)) return n === 16; // Mastercard
  if (/^3[47]/.test(d)) return n === 15; // Amex
  if (/^(5061|650|507865)/.test(d)) return n >= 16 && n <= 19; // Verve
  if (/^(6011|64[4-9]|65)/.test(d)) return n >= 16 && n <= 19; // Discover
  if (/^35(2[89]|[3-8])/.test(d)) return n >= 16 && n <= 19; // JCB
  if (/^3(0[0-5]|[689])/.test(d)) return n >= 14 && n <= 19; // Diners
  if (/^62/.test(d)) return n >= 16 && n <= 19; // UnionPay
  return false;
}

const card: Detector = {
  category: "credit_card",
  find: (t) =>
    scan(t, /(?<![\d-])[2-6]\d{3}(?:[ -]?\d{2,6}){2,4}(?![\d-])/g, "credit_card", "CARD", {
      keep: (_m, v) => {
        const d = v.replace(/\D/g, "");
        return plausibleCard(d) && luhn(d);
      },
    }),
};

const ip: Detector = {
  category: "ip",
  find: (t) =>
    scan(t, /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.]*\d)/g, "ip", "IP", {
      keep: (m, v) => {
        if (/^(0\.0\.0\.0|127\.|255\.)/.test(v)) return false;
        const before = t.slice(Math.max(0, m.index - 12), m.index);
        return !/(version|\bv|release|firmware)\s*$/i.test(before);
      },
    }),
};

const govId: Detector = {
  category: "ssn",
  find: (t) => [
    ...scan(t, /(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g, "ssn", "SSN"),
    ...scan(t, /\b(BVN|NIN|bank verification number|national identification number)\b[^\d\n]{0,20}(\d{11})(?!\d)/gi, "ssn", "ID", {
      group: 2,
    }),
  ],
};

const BANK_CONTEXT =
  /\b(account|acct|acc\.? ?no|a\/c|nuban|bank|gtbank|gtb|access|first ?bank|uba|zenith|fidelity|sterling|wema|union|stanbic|ecobank|fcmb|opay|kuda|moniepoint|palmpay)\b/i;

/** 10-digit Nigerian account numbers (NUBAN), only when banking words are nearby. */
const bankAccount: Detector = {
  category: "bank_account",
  find: (t) =>
    scan(t, /(?<![\d\w])\d{10}(?![\d\w])/g, "bank_account", "BANK_ACCOUNT", {
      keep: (m) => {
        const around = t.slice(Math.max(0, m.index - 40), m.index + 10 + 40);
        return BANK_CONTEXT.test(around);
      },
    }),
};

export const DETECTORS: Detector[] = [
  privateKey,
  jwt,
  apiKeys,
  credentialUrl,
  secretAssignment,
  email,
  card,
  govId,
  bankAccount,
  phone,
  ip,
];
