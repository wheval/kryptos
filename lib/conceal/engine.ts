/**
 * Redact and restore.
 *
 * `redact` swaps sensitive values for placeholders like [KRYPTOS:EMAIL_1].
 * A `Session` remembers which placeholder stands for which value, so:
 *   - the same value gets the same placeholder every time in a conversation,
 *   - `restore` can put the real values back into the model's reply, locally.
 */
import { DETECTORS, type Span } from "./detectors";
import type { ConcealCategory, ConcealMatch } from "./types";

export type DetectOptions = {
  categories: Iterable<ConcealCategory>;
  wordList?: string[];
  customPatterns?: string[];
};

export type Session = {
  byValue: Map<string, string>;
  byToken: Map<string, string>;
  counts: Map<string, number>;
};

export function createSession(): Session {
  return { byValue: new Map(), byToken: new Map(), counts: new Map() };
}

const PLACEHOLDER_RE = /\[KRYPTOS:[A-Z]+(?:_[A-Z]+)*_\d+\]/g;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Find every sensitive span, resolved so no two overlap. */
export function detect(text: string, opts: DetectOptions): Span[] {
  const enabled = new Set(opts.categories);
  const hits: Span[] = [];

  for (const d of DETECTORS) {
    if (enabled.has(d.category)) hits.push(...d.find(text));
  }

  if (enabled.has("custom")) {
    for (const src of opts.customPatterns ?? []) {
      let re: RegExp;
      try {
        re = new RegExp(src, "gi");
      } catch {
        continue; // ignore a broken user pattern
      }
      for (const m of text.matchAll(re)) {
        if (m[0]) hits.push({ start: m.index!, end: m.index! + m[0].length, category: "custom", label: "CUSTOM" });
      }
    }
  }

  for (const word of opts.wordList ?? []) {
    const w = word.trim();
    if (!w) continue;
    for (const m of text.matchAll(new RegExp(`(?<![\\w])${escapeRe(w)}(?![\\w])`, "gi"))) {
      hits.push({ start: m.index!, end: m.index! + m[0].length, category: "company", label: "TERM" });
    }
  }

  // Never touch placeholders that are already in the text.
  const protectedRanges = [...text.matchAll(PLACEHOLDER_RE)].map((m) => [m.index!, m.index! + m[0].length]);
  const usable = hits.filter((h) => !protectedRanges.some(([a, b]) => h.start < b! && a! < h.end));

  // Earliest first; on a tie keep the longest.
  usable.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Span[] = [];
  let cursor = 0;
  for (const h of usable) {
    if (h.start < cursor || h.end <= h.start) continue;
    out.push(h);
    cursor = h.end;
  }
  return out;
}

function placeholderFor(value: string, label: string, session: Session): string {
  const existing = session.byValue.get(value);
  if (existing) return existing;
  const n = (session.counts.get(label) ?? 0) + 1;
  session.counts.set(label, n);
  const token = `[KRYPTOS:${label}_${n}]`;
  session.byValue.set(value, token);
  session.byToken.set(token, value);
  return token;
}

export function redact(
  text: string,
  opts: DetectOptions,
  session: Session = createSession(),
): { redacted: string; matches: ConcealMatch[]; session: Session } {
  const spans = detect(text, opts);
  const matches: ConcealMatch[] = [];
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

/**
 * Put real values back into text from the model. Models sometimes drop the
 * brackets or wrap the token in backticks, so those forms are accepted too.
 */
export function restore(text: string, session: Session): string {
  if (!session.byToken.size) return text;
  return text.replace(/\[?KRYPTOS:([A-Z]+(?:_[A-Z]+)*_\d+)\]?/g, (whole, name: string) => {
    return session.byToken.get(`[KRYPTOS:${name}]`) ?? whole;
  });
}

/** Plain-object form of a session, for chrome.storage.session or JSON. */
export function serializeSession(s: Session): { tokens: [string, string][]; counts: [string, number][] } {
  return { tokens: [...s.byToken.entries()], counts: [...s.counts.entries()] };
}

export function deserializeSession(data: { tokens?: [string, string][]; counts?: [string, number][] } | undefined): Session {
  const s = createSession();
  for (const [token, value] of data?.tokens ?? []) {
    s.byToken.set(token, value);
    s.byValue.set(value, token);
  }
  for (const [label, n] of data?.counts ?? []) s.counts.set(label, n);
  return s;
}
