import { describe, expect, it } from "vitest";
import { conceal } from "./index";
import { PRESET_CIPHERS } from "@/lib/profiles/ciphers";

const everyday = PRESET_CIPHERS.find((c) => c.id === "everyday")!;
const work = PRESET_CIPHERS.find((c) => c.id === "work")!;
const builder = PRESET_CIPHERS.find((c) => c.id === "builder")!;

describe("conceal", () => {
  it("redacts API keys (everyday)", () => {
    const r = conceal("use sk-abcdefghijklmnopqrstuvwxyz123456 please", everyday);
    expect(r.redacted).not.toContain("sk-abcdefghijklmnopqrstuvwxyz123456");
    expect(r.matches.some((m) => m.category === "api_key")).toBe(true);
  });

  it("redacts env values (builder)", () => {
    const r = conceal(
      "DATABASE_URL=postgres://u:p@h/db OPENAI_API_KEY=sk-testkey1234567890abcd",
      builder,
    );
    expect(r.redacted).toMatch(/KRYPTOS/);
    expect(r.matches.length).toBeGreaterThan(0);
  });

  it("redacts emails in work cipher", () => {
    const r = conceal("Contact jane.doe@acme.com for details", work);
    expect(r.redacted).not.toContain("jane.doe@acme.com");
  });

  it("applies custom word list", () => {
    const cipher = {
      ...PRESET_CIPHERS.find((c) => c.id === "custom")!,
      wordList: ["Nightshade"],
    };
    const r = conceal("Launch Nightshade next week", cipher);
    expect(r.redacted).not.toContain("Nightshade");
  });

  it("redacts Nigerian and international phone numbers", () => {
    for (const phone of [
      "+234 803 123 4567",
      "+2348031234567",
      "08031234567",
      "0803 123 4567",
      "+44 20 7946 0958",
      "(555) 123-4567",
    ]) {
      const r = conceal(`call me on ${phone} today`, everyday);
      expect(r.redacted).not.toContain(phone);
    }
  });

  it("leaves years, ports and short numbers alone", () => {
    for (const text of ["shipped in 2026", "runs on port 3000", "order 12345"]) {
      const r = conceal(text, everyday);
      expect(r.matches.filter((m) => m.category === "phone")).toHaveLength(0);
    }
  });
});
