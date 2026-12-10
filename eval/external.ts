/**
 * Score Kryptos on independent, labelled (synthetic) datasets from ai4privacy:
 *   - pii-masking-400k, English validation (used to find v2's weak spots)
 *   - pii-masking-300k, English validation (held out: never looked at while
 *     changing detectors, so it is the fair number)
 *
 * The data is not in this repo (its licence allows non-commercial use with
 * credit, and no redistribution). Download it yourself, then:
 *
 *   curl -L -o /tmp/1en.jsonl \
 *     https://huggingface.co/datasets/ai4privacy/pii-masking-400k/resolve/main/data/validation/1en.jsonl
 *   npx tsx eval/external.ts /tmp/1en.jsonl
 *
 * Caught:      every character of the labelled value is inside a redaction.
 * Partial:     some of it is redacted, some leaks.
 * False alarm: a redaction that touches no labelled value of any type.
 */
import { readFileSync } from "node:fs";
import { detect } from "../lib/conceal/engine";
import type { ConcealCategory } from "../lib/conceal/types";

const file = process.argv[2];
if (!file) {
  console.error("usage: npx tsx eval/external.ts <path to 1en.jsonl>");
  process.exit(1);
}

const ALL: ConcealCategory[] = [
  "env", "api_key", "private_key", "email", "phone", "ssn", "credit_card",
  "bank_account", "ip", "jwt", "connection_string",
];

/** Dataset labels that Kryptos claims to handle. */
const IN_SCOPE: Record<string, string> = {
  EMAIL: "email",
  TELEPHONENUM: "phone",
  CREDITCARDNUMBER: "card",
  SOCIALNUM: "ssn",
  PASSWORD: "password",
  // pii-masking-300k names
  TEL: "phone",
  SOCIALNUMBER: "ssn",
  PASS: "password",
  IP: "ip",
};

type Row = { source_text: string; privacy_mask: { label: string; start: number; end: number; value: string }[] };

function luhn(d: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = d.charCodeAt(i) - 48;
    if (alt && (n *= 2) > 9) n -= 9;
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

const stats = new Map<string, { total: number; caught: number; partial: number }>();
const bump = (k: string, f: "total" | "caught" | "partial") => {
  const s = stats.get(k) ?? { total: 0, caught: 0, partial: 0 };
  s[f]++;
  stats.set(k, s);
};
const missesByLabel = new Map<string, string[]>();
let rows = 0;
let redactions = 0;
let falseAlarms = 0;
const alarmSamples: string[] = [];

for (const line of readFileSync(file, "utf8").split("\n")) {
  if (!line.trim()) continue;
  const row = JSON.parse(line) as Row;
  rows++;
  const text = row.source_text;
  const spans = detect(text, { categories: ALL });
  const covered = new Uint8Array(text.length);
  for (const s of spans) covered.fill(1, s.start, s.end);

  for (const m of row.privacy_mask) {
    let n = 0;
    for (let i = m.start; i < m.end; i++) n += covered[i]!;
    const full = n === m.end - m.start;
    const group = IN_SCOPE[m.label] ? IN_SCOPE[m.label]! : `out of scope: ${m.label}`;
    bump(group, "total");
    if (full) bump(group, "caught");
    else if (n > 0) bump(group, "partial");
    else if (IN_SCOPE[m.label]) {
      const list = missesByLabel.get(m.label) ?? [];
      if (list.length < 8) list.push(m.value);
      missesByLabel.set(m.label, list);
    }
    if (m.label === "CREDITCARDNUMBER" && luhn(m.value.replace(/\D/g, ""))) {
      bump("card (Luhn-valid only)", "total");
      if (full) bump("card (Luhn-valid only)", "caught");
    }
  }

  for (const s of spans) {
    redactions++;
    const hit = row.privacy_mask.some((m) => s.start < m.end && m.start < s.end);
    if (!hit) {
      falseAlarms++;
      if (alarmSamples.length < 15) alarmSamples.push(`${s.label}: "${text.slice(s.start, s.end)}"`);
    }
  }
}

const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");
console.log(`\n${file.split("/").pop()}: ${rows} texts\n`);
console.log("| Type | Caught | Partly hidden | Rate |\n|---|---|---|---|");
const keys = [...stats.keys()].sort((a, b) => Number(a.startsWith("out")) - Number(b.startsWith("out")) || a.localeCompare(b));
for (const k of keys) {
  const s = stats.get(k)!;
  console.log(`| ${k} | ${s.caught}/${s.total} | ${s.partial} | ${pct(s.caught, s.total)} |`);
}
console.log(`\nRedactions: ${redactions}, false alarms: ${falseAlarms} (precision ${pct(redactions - falseAlarms, redactions)})`);
console.log("\nSample misses:");
for (const [label, vals] of missesByLabel) console.log(`  ${label}: ${vals.map((v) => JSON.stringify(v)).join(", ")}`);
console.log("\nSample false alarms:\n  " + alarmSamples.join("\n  "));
