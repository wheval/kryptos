/**
 * Scores a redaction engine against eval/corpus.ts.
 *
 *   npx tsx eval/run.ts            # current engine
 *   npx tsx eval/run.ts --json     # also write eval/results.json
 *
 * Caught:       a labelled value no longer appears anywhere in the output.
 * False alarm:  a redaction that overlaps no labelled value.
 */
import { writeFileSync } from "node:fs";
import { CASES, type Kind } from "./corpus";
import { conceal } from "../lib/conceal";
import { PRESET_CIPHERS } from "../lib/profiles/ciphers";

type Span = { start: number; end: number; original: string };
export type Engine = (text: string) => { redacted: string; spans: Span[] };

const ALL = PRESET_CIPHERS.find((c) => c.id === "custom")!;
const engine: Engine = (text) => {
  const r = conceal(text, {
    ...ALL,
    depth: "deep",
    categories: [
      "env", "api_key", "private_key", "email", "phone", "ssn", "credit_card",
      "bank_account", "ip", "jwt", "connection_string",
    ],
    customPatterns: [],
    wordList: [],
  });
  return { redacted: r.redacted, spans: r.matches };
};

function occurrences(text: string, value: string): [number, number][] {
  const out: [number, number][] = [];
  let i = text.indexOf(value);
  while (i !== -1) {
    out.push([i, i + value.length]);
    i = text.indexOf(value, i + 1);
  }
  return out;
}

const perKind = new Map<Kind, { total: number; caught: number }>();
let spansTotal = 0;
let falseAlarms = 0;
let cleanCases = 0;
let cleanTouched = 0;
const misses: string[] = [];
const alarms: string[] = [];

for (const c of CASES) {
  const { redacted, spans } = engine(c.text);
  for (const h of c.hide) {
    const k = perKind.get(h.kind) ?? { total: 0, caught: 0 };
    k.total++;
    if (redacted.includes(h.value)) misses.push(`${c.id} [${h.kind}] ${h.value.slice(0, 40)}`);
    else k.caught++;
    perKind.set(h.kind, k);
  }
  const labelled = c.hide.flatMap((h) => occurrences(c.text, h.value));
  for (const s of spans) {
    spansTotal++;
    const hit = labelled.some(([a, b]) => s.start < b && a < s.end);
    if (!hit) {
      falseAlarms++;
      alarms.push(`${c.id} "${s.original.slice(0, 50).replace(/\n/g, "\\n")}"  in: ${c.text.slice(0, 60).replace(/\n/g, "\\n")}`);
    }
  }
  if (c.hide.length === 0) {
    cleanCases++;
    if (spans.length) cleanTouched++;
  }
}

const totals = [...perKind.values()].reduce(
  (a, b) => ({ total: a.total + b.total, caught: a.caught + b.caught }),
  { total: 0, caught: 0 },
);
const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");

console.log(`\nKryptos eval: ${CASES.length} prompts, ${totals.total} labelled values, ${cleanCases} clean prompts\n`);
console.log("| Kind | Caught | Rate |\n|---|---|---|");
for (const [kind, v] of [...perKind.entries()].sort()) {
  console.log(`| ${kind} | ${v.caught}/${v.total} | ${pct(v.caught, v.total)} |`);
}
console.log(`| **All** | **${totals.caught}/${totals.total}** | **${pct(totals.caught, totals.total)}** |`);
console.log(
  `\nRedactions: ${spansTotal}, false alarms: ${falseAlarms} (precision ${pct(spansTotal - falseAlarms, spansTotal)})`,
);
console.log(`Clean prompts wrongly touched: ${cleanTouched}/${cleanCases}`);
if (misses.length) console.log(`\nMissed:\n  ${misses.join("\n  ")}`);
if (alarms.length) console.log(`\nFalse alarms:\n  ${alarms.join("\n  ")}`);

if (process.argv.includes("--json")) {
  writeFileSync(
    new URL("./results.json", import.meta.url),
    JSON.stringify(
      {
        prompts: CASES.length,
        labelled: totals.total,
        caught: totals.caught,
        recall: totals.caught / totals.total,
        redactions: spansTotal,
        falseAlarms,
        precision: (spansTotal - falseAlarms) / spansTotal,
        cleanPrompts: cleanCases,
        cleanTouched,
        perKind: Object.fromEntries(perKind),
      },
      null,
      2,
    ) + "\n",
  );
}
