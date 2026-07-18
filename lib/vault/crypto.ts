const SECRET_KEY = "kryptos.localSecret.v1";

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return [...u8].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.replace(/^0x/, "");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function asBufferSource(bytes: Uint8Array): BufferSource {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}

export function getOrCreateLocalSecret(): Uint8Array<ArrayBuffer> {
  if (typeof window === "undefined") return new Uint8Array(32);
  let hex = localStorage.getItem(SECRET_KEY);
  if (!hex) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    hex = toHex(bytes);
    localStorage.setItem(SECRET_KEY, hex);
  }
  return fromHex(hex);
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toHex(digest);
}

async function importAesKey(secret: Uint8Array): Promise<CryptoKey> {
  // Derive AES key material from secret via SHA-256
  const hash = await crypto.subtle.digest("SHA-256", asBufferSource(secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptNote(
  body: string,
  secret: Uint8Array
): Promise<{ ciphertext: string; iv: string }> {
  const key = await importAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(body)
  );
  return { ciphertext: toHex(ct), iv: toHex(iv) };
}

export async function decryptNote(
  ciphertext: string,
  iv: string,
  secret: Uint8Array
): Promise<string> {
  const key = await importAesKey(secret);
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: asBufferSource(fromHex(iv)) },
    key,
    asBufferSource(fromHex(ciphertext))
  );
  return new TextDecoder().decode(pt);
}

export { toHex, fromHex };
