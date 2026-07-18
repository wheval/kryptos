import { describe, expect, it } from "vitest";
import { conceal } from "./pipeline";
import { PRESET_PROFILES } from "@/lib/profiles/presets";

const developer = PRESET_PROFILES[0];
const customer = PRESET_PROFILES[1];

describe("conceal pipeline", () => {
  it("redacts dotenv assignments and emails", async () => {
    const input = `OPENAI_API_KEY=sk-abc1234567890xyzabcdef
Contact me at alice@example.com please.`;
    const result = await conceal(input, developer);
    expect(result.cleaned).not.toContain("sk-abc");
    expect(result.cleaned).not.toContain("alice@example.com");
    expect(result.cleaned).toContain("[CRYPTO:");
    expect(result.findings.length).toBeGreaterThanOrEqual(2);
  });

  it("redacts PEM blocks", async () => {
    const input = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC
-----END PRIVATE KEY-----`;
    const result = await conceal(input, developer);
    expect(result.cleaned).toContain("[CRYPTO:PRIVATE_KEY]");
    expect(result.cleaned).not.toContain("MIIEvQIBADANBg");
  });

  it("redacts custom words", async () => {
    const custom = {
      ...PRESET_PROFILES[2],
      customWords: ["Nightshade"],
    };
    const result = await conceal("Ship Project Nightshade next week", custom);
    expect(result.cleaned).toMatch(/\[CRYPTO:CUSTOM:NIGHTSHADE\]/i);
  });

  it("customer profile catches phone-ish numbers", async () => {
    const result = await conceal("Call 555-123-4567 about the invoice", customer);
    expect(result.findings.some((f) => f.label === "PHONE" || f.label === "SSN_LIKE")).toBe(
      true
    );
  });
});
