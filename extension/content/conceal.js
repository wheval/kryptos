/* Generated from lib/conceal by npm run build:extension. Do not edit. */
"use strict";
(() => {
  // lib/conceal/detectors.ts
  function scan(text, re, category, label, opts = {}) {
    const out = [];
    const rx = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m;
    while ((m = rx.exec(text)) !== null) {
      if (m[0] === "") {
        rx.lastIndex++;
        continue;
      }
      const g = opts.group ?? 0;
      const value = m[g];
      if (!value) continue;
      if (opts.keep && !opts.keep(m, value)) {
        rx.lastIndex = m.index + 1;
        continue;
      }
      const offset = g === 0 ? 0 : m[0].indexOf(value, groupOffsetHint(m, g));
      const start = m.index + Math.max(0, offset);
      out.push({ start, end: start + value.length, label, category });
    }
    return out;
  }
  function groupOffsetHint(m, g) {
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
  var B = "(?<![A-Za-z0-9_\\-])";
  var E = "(?![A-Za-z0-9_\\-])";
  var KEY_PATTERNS = [
    /sk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{32,}/,
    // Anthropic
    /sk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/,
    // OpenAI
    /gh[pousr]_[A-Za-z0-9]{36,}/,
    // GitHub classic
    /github_pat_[A-Za-z0-9_]{50,}/,
    // GitHub fine-grained
    /glpat-[A-Za-z0-9_-]{20,}/,
    // GitLab
    /(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/,
    // Stripe, Paystack
    /FLWSECK(?:_TEST)?-[a-f0-9]{32}-X/,
    // Flutterwave
    /AIza[0-9A-Za-z_-]{35}/,
    // Google
    /xox[abposr]-[A-Za-z0-9-]{10,}/,
    // Slack
    /(?:AKIA|ASIA)[0-9A-Z]{16}/,
    // AWS access key id
    /SG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}/,
    // SendGrid
    /npm_[A-Za-z0-9]{36}/,
    // npm
    /hf_[A-Za-z]{34}/,
    // Hugging Face
    /SK[0-9a-fA-F]{32}/
    // Twilio
  ];
  var KEY_RE = new RegExp(`${B}(?:${KEY_PATTERNS.map((r) => r.source).join("|")})${E}`, "g");
  var apiKeys = {
    category: "api_key",
    find: (t) => [
      ...scan(t, KEY_RE, "api_key", "API_KEY"),
      // Authorization: Bearer <opaque token>
      ...scan(t, /\bBearer\s+([A-Za-z0-9._~+/-]{20,}=*)/g, "api_key", "TOKEN", { group: 1 })
    ]
  };
  var jwt = {
    category: "jwt",
    find: (t) => scan(t, /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "jwt", "JWT")
  };
  var privateKey = {
    category: "private_key",
    find: (t) => scan(
      t,
      /-----BEGIN ((?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?)-----[\s\S]*?-----END \1-----/g,
      "private_key",
      "PRIVATE_KEY"
    )
  };
  var credentialUrl = {
    category: "connection_string",
    find: (t) => scan(t, /\b[a-z][a-z0-9+.-]*:\/\/([^\s:/@'"`]*):([^\s@'"`/]+)@[^\s'"`]+/gi, "connection_string", "PASSWORD", {
      group: 2
    })
  };
  var SENSITIVE_KEY = /(pass(word|wd|phrase|code)?|pwd|secret|token|api[-_]?key|access[-_]?key|private[-_]?key|credential|signing|auth[-_]?key|session[-_]?key|encryption[-_]?key|client[-_]?secret)/i;
  var NOT_SECRET_KEY = /(_type|_url|_uri|_path|_file|_name|_id|_header|_expires?|_ttl|_length|_count|_algo(rithm)?)$/i;
  function isReference(v) {
    return /^(process\.env|import\.meta\.env|os\.environ|env\(|getenv|\$\{|\$[A-Z_]|<|\{\{|%\(|\[KRYPTOS:)/i.test(v) || /^(null|undefined|true|false|none|nil|""|''|changeme|xxx+|\*+|your[-_ ].*|example.*|placeholder.*)$/i.test(v);
  }
  function looksSecret(v, keyIsPassword) {
    if (v.length < 6) return keyIsPassword && v.length >= 4;
    if (/^[A-Za-z]+$/.test(v)) return keyIsPassword;
    if (/^\d{1,5}$/.test(v)) return false;
    return true;
  }
  var ASSIGN_RE = /(["']?)([A-Za-z_][A-Za-z0-9_.-]{1,64})\1\s*(?::|=|:=|=>)\s*(["'`]?)([^\s"'`,;}{)]{4,})\3/g;
  var secretAssignment = {
    category: "env",
    find: (t) => {
      const spans = scan(t, ASSIGN_RE, "env", "SECRET", {
        group: 4,
        keep: (m, value) => {
          const key = m[2];
          if (!SENSITIVE_KEY.test(key) || NOT_SECRET_KEY.test(key)) return false;
          if (isReference(value)) return false;
          return looksSecret(value, /pass|pwd/i.test(key));
        }
      });
      spans.push(
        ...scan(t, /\b(?:pass(?:word|wd|phrase|code)?|pwd)\b\s*(?::|=|\bis\b)\s*["'`]?([^\s<"'`]{4,}?)["'`]?(?=[.,;]?(?:\s|<|$))/gi, "env", "SECRET", {
          group: 1,
          keep: (_m, v) => !isReference(v) && !/^(required|optional|reset|protected|manager|field|hash)$/i.test(v)
        })
      );
      spans.push(
        ...scan(t, /\b(?:password|passcode|passphrase|pin)\s+(?:is|=)\s+["'`]?([^\s"'`]{4,}?)["'`]?(?=[\s.,;!?]*(?:\s|$))/gi, "env", "SECRET", {
          group: 1,
          keep: (_m, v) => !isReference(v)
        })
      );
      return spans;
    }
  };
  var email = {
    category: "email",
    find: (t) => scan(t, new RegExp("(?<![\\p{L}\\p{N}._%+-])[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,}(?![\\p{L}\\p{N}])", "gu"), "email", "EMAIL")
  };
  var PHONE_RE = new RegExp(
    "(?<![\\w+.\\-/])(?:" + [
      // International: +234 803 123 4567, +44 20 7946 0958
      String.raw`\+\d{1,3}(?:[-.\s]?\(?\d{1,4}\)?){2,5}`,
      // Nigerian local: 0803 123 4567, 08031234567
      String.raw`0[789][01]\d[-.\s]?\d{3}[-.\s]?\d{4}`,
      // North American: (555) 123-4567, 555-123-4567. The area code can't start with 0 or 1,
      // which also keeps Unix timestamps out.
      String.raw`(?:1[-.\s]?)?(?:\([2-9]\d{2}\)\s?|[2-9]\d{2}[-.\s])\d{3}[-.\s]\d{4}`
    ].join("|") + ")(?![\\w.\\-/]?\\d)",
    "g"
  );
  var LABELLED_PHONE_RE = /\b(?:phone|tel|telephone|mobile|cell|call|fax|whatsapp|contact|reach me)\b(?:\s*(?:no\.?|number|#|on|at))?[\s:.-]{0,4}((?:\+|\(|0)[\d().\s-]{6,20}\d)/gi;
  var phone = {
    category: "phone",
    find: (t) => [
      ...scan(t, PHONE_RE, "phone", "PHONE", { keep: (_m, v) => v.replace(/\D/g, "").length >= 10 }),
      ...scan(t, LABELLED_PHONE_RE, "phone", "PHONE", {
        group: 1,
        keep: (_m, v) => {
          const n = v.replace(/\D/g, "").length;
          return n >= 8 && n <= 15;
        }
      })
    ]
  };
  function luhn(digits) {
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
  function plausibleCard(d) {
    const n = d.length;
    if (/^4/.test(d)) return n === 13 || n === 16 || n === 19;
    if (/^(5[1-5]|2(2[2-9][1-9]|2[3-9]|[3-6]|7[01]|720))/.test(d)) return n === 16;
    if (/^3[47]/.test(d)) return n === 15;
    if (/^(5061|650|507865)/.test(d)) return n >= 16 && n <= 19;
    if (/^(6011|64[4-9]|65)/.test(d)) return n >= 16 && n <= 19;
    if (/^35(2[89]|[3-8])/.test(d)) return n >= 16 && n <= 19;
    if (/^3(0[0-5]|[689])/.test(d)) return n >= 14 && n <= 19;
    if (/^62/.test(d)) return n >= 16 && n <= 19;
    return false;
  }
  var card = {
    category: "credit_card",
    find: (t) => scan(t, /(?<![\d-])[2-6]\d{3}(?:[ -]?\d{2,6}){2,4}(?![\d-])/g, "credit_card", "CARD", {
      keep: (_m, v) => {
        const d = v.replace(/\D/g, "");
        return plausibleCard(d) && luhn(d);
      }
    })
  };
  var ip = {
    category: "ip",
    find: (t) => scan(t, /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.]*\d)/g, "ip", "IP", {
      keep: (m, v) => {
        if (/^(0\.0\.0\.0|127\.|255\.)/.test(v)) return false;
        const before = t.slice(Math.max(0, m.index - 12), m.index);
        return !/(version|\bv|release|firmware)\s*$/i.test(before);
      }
    })
  };
  var govId = {
    category: "ssn",
    find: (t) => [
      ...scan(t, /(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g, "ssn", "SSN"),
      ...scan(t, /\b(BVN|NIN|bank verification number|national identification number)\b[^\d\n]{0,20}(\d{11})(?!\d)/gi, "ssn", "ID", {
        group: 2
      })
    ]
  };
  var BANK_CONTEXT = /\b(account|acct|acc\.? ?no|a\/c|nuban|bank|gtbank|gtb|access|first ?bank|uba|zenith|fidelity|sterling|wema|union|stanbic|ecobank|fcmb|opay|kuda|moniepoint|palmpay)\b/i;
  var bankAccount = {
    category: "bank_account",
    find: (t) => scan(t, /(?<![\d\w])\d{10}(?![\d\w])/g, "bank_account", "BANK_ACCOUNT", {
      keep: (m) => {
        const around = t.slice(Math.max(0, m.index - 40), m.index + 10 + 40);
        return BANK_CONTEXT.test(around);
      }
    })
  };
  var DETECTORS = [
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
    ip
  ];

  // lib/conceal/engine.ts
  function createSession() {
    return { byValue: /* @__PURE__ */ new Map(), byToken: /* @__PURE__ */ new Map(), counts: /* @__PURE__ */ new Map() };
  }
  var PLACEHOLDER_RE = /\[KRYPTOS:[A-Z]+(?:_[A-Z]+)*_\d+\]/g;
  var escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function detect(text, opts) {
    const enabled = new Set(opts.categories);
    const hits = [];
    for (const d of DETECTORS) {
      if (enabled.has(d.category)) hits.push(...d.find(text));
    }
    if (enabled.has("custom")) {
      for (const src of opts.customPatterns ?? []) {
        let re;
        try {
          re = new RegExp(src, "gi");
        } catch {
          continue;
        }
        for (const m of text.matchAll(re)) {
          if (m[0]) hits.push({ start: m.index, end: m.index + m[0].length, category: "custom", label: "CUSTOM" });
        }
      }
    }
    for (const word of opts.wordList ?? []) {
      const w = word.trim();
      if (!w) continue;
      for (const m of text.matchAll(new RegExp(`(?<![\\w])${escapeRe(w)}(?![\\w])`, "gi"))) {
        hits.push({ start: m.index, end: m.index + m[0].length, category: "company", label: "TERM" });
      }
    }
    const protectedRanges = [...text.matchAll(PLACEHOLDER_RE)].map((m) => [m.index, m.index + m[0].length]);
    const usable = hits.filter((h) => !protectedRanges.some(([a, b]) => h.start < b && a < h.end));
    usable.sort((a, b) => a.start - b.start || b.end - a.end);
    const out = [];
    let cursor = 0;
    for (const h of usable) {
      if (h.start < cursor || h.end <= h.start) continue;
      out.push(h);
      cursor = h.end;
    }
    return out;
  }
  function placeholderFor(value, label, session) {
    const existing = session.byValue.get(value);
    if (existing) return existing;
    const n = (session.counts.get(label) ?? 0) + 1;
    session.counts.set(label, n);
    const token = `[KRYPTOS:${label}_${n}]`;
    session.byValue.set(value, token);
    session.byToken.set(token, value);
    return token;
  }
  function redact(text, opts, session = createSession()) {
    const spans = detect(text, opts);
    const matches = [];
    let redacted = "";
    let last = 0;
    for (const s of spans) {
      const original = text.slice(s.start, s.end);
      const replacement = placeholderFor(original, s.label, session);
      matches.push({ category: s.category, original, replacement, start: s.start, end: s.end });
      redacted += text.slice(last, s.start) + replacement;
      last = s.end;
    }
    redacted += text.slice(last);
    return { redacted, matches, session };
  }
  function restore(text, session) {
    if (!session.byToken.size) return text;
    return text.replace(/\[?KRYPTOS:([A-Z]+(?:_[A-Z]+)*_\d+)\]?/g, (whole, name) => {
      return session.byToken.get(`[KRYPTOS:${name}]`) ?? whole;
    });
  }
  function serializeSession(s) {
    return { tokens: [...s.byToken.entries()], counts: [...s.counts.entries()] };
  }
  function deserializeSession(data) {
    const s = createSession();
    for (const [token, value] of data?.tokens ?? []) {
      s.byToken.set(token, value);
      s.byValue.set(value, token);
    }
    for (const [label, n] of data?.counts ?? []) s.counts.set(label, n);
    return s;
  }

  // lib/conceal/browser.ts
  var ALL = [
    "api_key",
    "jwt",
    "private_key",
    "env",
    "connection_string",
    "email",
    "phone",
    "ssn",
    "credit_card",
    "bank_account",
    "ip"
  ];
  var DEFAULTS = { enabled: true, restore: true, categories: ALL, wordList: [] };
  function conceal(text, cfg, session) {
    const config = { ...DEFAULTS, ...cfg ?? {} };
    if (!config.enabled) return { redacted: text, matches: 0, original: text, items: [] };
    const categories = new Set(config.categories);
    if (categories.has("ssn")) categories.add("bank_account");
    if (config.wordList.length) categories.add("company");
    const r = redact(text, { categories, wordList: config.wordList }, session);
    return {
      redacted: r.redacted,
      matches: r.matches.length,
      original: text,
      items: r.matches.map((m) => ({ category: m.category, replacement: m.replacement }))
    };
  }
  globalThis.KryptosConceal = {
    conceal,
    restore,
    createSession,
    serializeSession,
    deserializeSession,
    DEFAULTS
  };
})();
