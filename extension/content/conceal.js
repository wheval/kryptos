/**
 * Shared redaction engine for content scripts (no bundler).
 * Keep in sync with lib/conceal conceptually — rules-based PII/secret scrub.
 */
(function (global) {
  const RULES = [
    {
      category: "api_key",
      re: /\b(sk-[a-zA-Z0-9_-]{16,}|sk-ant-[a-zA-Z0-9_-]{16,}|sk-proj-[a-zA-Z0-9_-]{16,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g,
      label: "API_KEY",
    },
    {
      category: "jwt",
      re: /\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\b/g,
      label: "JWT",
    },
    {
      category: "env",
      re: /\b([A-Z][A-Z0-9_]{1,64})\s*=\s*(['"]?)([^\s#'"]{4,})\2/g,
      label: "ENV",
    },
    {
      category: "connection_string",
      re: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s'"]+/gi,
      label: "CONNECTION",
    },
    {
      category: "email",
      re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      label: "EMAIL",
    },
    {
      category: "phone",
      re: /(?<![\w+])(?:\+\d{1,3}(?:[-.\s]?\(?\d{2,4}\)?){2,4}|0[789][01]\d[-.\s]?\d{3}[-.\s]?\d{4}|(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})(?!\w)/g,
      label: "PHONE",
    },
    {
      category: "ssn",
      re: /\b\d{3}-\d{2}-\d{4}\b/g,
      label: "SSN",
    },
    {
      category: "private_key",
      re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
      label: "PRIVATE_KEY",
    },
  ];

  const DEFAULTS = {
    enabled: true,
    categories: [
      "api_key",
      "jwt",
      "env",
      "connection_string",
      "email",
      "phone",
      "ssn",
      "private_key",
    ],
    wordList: [],
  };

  function conceal(text, cfg) {
    const config = { ...DEFAULTS, ...(cfg || {}) };
    if (!config.enabled) {
      return { redacted: text, matches: 0, original: text };
    }
    const enabled = new Set(config.categories || DEFAULTS.categories);
    /** @type {{start:number,end:number,label:string}[]} */
    const hits = [];

    for (const rule of RULES) {
      if (!enabled.has(rule.category)) continue;
      const re = new RegExp(rule.re.source, rule.re.flags);
      let m;
      while ((m = re.exec(text)) !== null) {
        if (rule.category === "env" && m.length >= 4) {
          const value = m[3] || "";
          const valueStart = m.index + m[0].indexOf(value);
          hits.push({
            start: valueStart,
            end: valueStart + value.length,
            label: rule.label,
          });
          continue;
        }
        hits.push({
          start: m.index,
          end: m.index + m[0].length,
          label: rule.label,
        });
      }
    }

    for (const word of config.wordList || []) {
      const w = String(word).trim();
      if (!w) continue;
      const re = new RegExp(
        `\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
        "gi",
      );
      let m;
      while ((m = re.exec(text)) !== null) {
        hits.push({
          start: m.index,
          end: m.index + m[0].length,
          label: "WORDLIST",
        });
      }
    }

    hits.sort((a, b) => a.start - b.start || b.end - a.end);
    const selected = [];
    let cursor = 0;
    for (const h of hits) {
      if (h.start < cursor) continue;
      selected.push(h);
      cursor = h.end;
    }

    let out = "";
    let last = 0;
    const counts = {};
    for (const h of selected) {
      out += text.slice(last, h.start);
      counts[h.label] = (counts[h.label] || 0) + 1;
      out += `[KRYPTOS:${h.label}_${counts[h.label]}]`;
      last = h.end;
    }
    out += text.slice(last);
    return { redacted: out, matches: selected.length, original: text };
  }

  global.KryptosConceal = { conceal, DEFAULTS };
})(typeof globalThis !== "undefined" ? globalThis : self);
