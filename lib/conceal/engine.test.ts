import { describe, expect, it } from "vitest";
import { createSession, deserializeSession, detect, redact, restore, serializeSession } from "./engine";
import type { ConcealCategory } from "./types";

const ALL: ConcealCategory[] = [
  "env", "api_key", "private_key", "email", "phone", "ssn", "credit_card",
  "bank_account", "ip", "jwt", "connection_string",
];
const opts = { categories: ALL };
const key = ["sk", "-proj-", "a".repeat(10), "B".repeat(10), "1234567890"].join("");

describe("redact", () => {
  it("gives the same value the same placeholder", () => {
    const r = redact("mail ada@x.io then ada@x.io again, cc bola@y.ng", opts);
    expect(r.redacted).toBe("mail [KRYPTOS:EMAIL_1] then [KRYPTOS:EMAIL_1] again, cc [KRYPTOS:EMAIL_2]");
  });

  it("keeps numbering across messages in one session", () => {
    const s = createSession();
    redact("first ada@x.io", opts, s);
    const second = redact("now bola@y.ng and ada@x.io", opts, s);
    expect(second.redacted).toBe("now [KRYPTOS:EMAIL_2] and [KRYPTOS:EMAIL_1]");
  });

  it("hides only the password in a database URL", () => {
    const r = redact("postgres://app:S3cret!pw@db.local:5432/orders", opts);
    expect(r.redacted).toBe("postgres://app:[KRYPTOS:PASSWORD_1]@db.local:5432/orders");
  });

  it("hides secret values but not ordinary config", () => {
    const r = redact(`NODE_ENV=production\nPORT=3000\nJWT_SECRET=${key}`, opts);
    expect(r.redacted).toContain("NODE_ENV=production");
    expect(r.redacted).toContain("PORT=3000");
    expect(r.redacted).not.toContain(key);
  });

  it("ignores references to env vars", () => {
    expect(detect("password: process.env.DB_PASSWORD", opts)).toHaveLength(0);
    expect(detect("const apiKey = process.env.STRIPE_SECRET_KEY;", opts)).toHaveLength(0);
  });

  it("does not redact existing placeholders", () => {
    expect(detect("keep [KRYPTOS:EMAIL_1] as is", opts)).toHaveLength(0);
  });

  it("catches card numbers only when they pass the Luhn check", () => {
    expect(detect("card 4111 1111 1111 1111", opts)).toHaveLength(1);
    expect(detect("card 4111 1111 1111 1112", opts)).toHaveLength(0);
  });

  it("needs banking words nearby for 10-digit account numbers", () => {
    expect(detect("pay 0123456789 GTBank", opts)).toHaveLength(1);
    expect(detect("ticket 0123456789 is closed", opts)).toHaveLength(0);
  });

  it("leaves local and version-like IPs alone", () => {
    expect(detect("127.0.0.1 and 0.0.0.0 and version 1.2.3.4", opts)).toHaveLength(0);
    expect(detect("ssh 102.89.33.14", opts)).toHaveLength(1);
  });

  it("respects disabled categories", () => {
    expect(detect("ada@x.io", { categories: ["api_key"] })).toHaveLength(0);
  });
});

describe("restore", () => {
  it("puts real values back into the reply", () => {
    const s = createSession();
    redact(`key ${key} for ada@x.io`, opts, s);
    const reply = "Rotate [KRYPTOS:API_KEY_1] and email `KRYPTOS:EMAIL_1` the new one.";
    expect(restore(reply, s)).toBe(`Rotate ${key} and email \`ada@x.io\` the new one.`);
  });

  it("leaves unknown placeholders untouched", () => {
    const s = createSession();
    expect(restore("see [KRYPTOS:EMAIL_9]", s)).toBe("see [KRYPTOS:EMAIL_9]");
  });

  it("survives a round trip through storage", () => {
    const s = createSession();
    redact("ada@x.io", opts, s);
    const copy = deserializeSession(JSON.parse(JSON.stringify(serializeSession(s))));
    expect(restore("[KRYPTOS:EMAIL_1]", copy)).toBe("ada@x.io");
    redact("bola@y.ng", opts, copy);
    expect(copy.byValue.get("bola@y.ng")).toBe("[KRYPTOS:EMAIL_2]");
  });
});
