/**
 * Rasterize the shared Kryptos mark into favicon + extension icons.
 * Pure Node (zlib PNG) — no sharp required.
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const brandDir = join(root, "public", "brand");
const extIcons = join(root, "extension", "icons");
const publicDir = join(root, "public");

mkdirSync(brandDir, { recursive: true });
mkdirSync(extIcons, { recursive: true });

// Colors from brand
const BG = [13, 13, 13];
const DISC = [15, 61, 50];
const RING = [16, 163, 127];
const ACCENT = [94, 234, 212];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type);
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function setPixel(buf, size, x, y, rgb) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const row = y * (1 + size * 3);
  const i = row + 1 + x * 3;
  buf[i] = rgb[0];
  buf[i + 1] = rgb[1];
  buf[i + 2] = rgb[2];
}

function dist(x, y, cx, cy) {
  const dx = x - cx;
  const dy = y - cy;
  return Math.sqrt(dx * dx + dy * dy);
}

function drawMark(size) {
  // row filter byte + RGB
  const raw = Buffer.alloc((1 + size * 3) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (1 + size * 3)] = 0;
  }

  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const rOuter = size * 0.33;
  const rRing = size * 0.14;
  const rCore = size * 0.055;
  const stroke = Math.max(1.2, size * 0.028);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // rounded square bg
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;
      const pad = 0.06;
      const rx = 0.18;
      // soft rounded rect
      const inSquare =
        nx > pad &&
        nx < 1 - pad &&
        ny > pad &&
        ny < 1 - pad;

      let rgb = BG;
      if (inSquare) {
        const d = dist(x + 0.5, y + 0.5, cx, cy);
        if (d <= rOuter) {
          rgb = DISC;
          // outer ring
          if (Math.abs(d - rOuter) < stroke * 1.1) rgb = RING;
          // inner circle stroke
          if (Math.abs(d - rRing) < stroke) rgb = ACCENT;
          // core
          if (d <= rCore) rgb = RING;
          // accent arcs (top-left / bottom-right)
          const a1 = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
          if (
            d > rRing + stroke * 2 &&
            d < rOuter - stroke * 2 &&
            ((a1 > -2.6 && a1 < -1.0) || (a1 > 0.5 && a1 < 2.1)) &&
            Math.abs(d - (rOuter + rRing) / 2) < stroke * 0.9
          ) {
            rgb = ACCENT;
          }
        }
      }
      setPixel(raw, size, x, y, rgb);
    }
  }

  const compressed = deflateSync(raw);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const sizes = {
  favicon: 32,
  "icon-16": 16,
  "icon-32": 32,
  "icon-48": 48,
  "icon-128": 128,
  "icon-180": 180,
  "icon-512": 512,
};

for (const [name, size] of Object.entries(sizes)) {
  const png = drawMark(size);
  writeFileSync(join(brandDir, `${name}.png`), png);
}

// App public roots
writeFileSync(join(publicDir, "favicon.ico"), drawMark(32)); // browsers accept PNG-as-ico sometimes; also write png
writeFileSync(join(publicDir, "favicon.png"), drawMark(32));
writeFileSync(join(publicDir, "apple-touch-icon.png"), drawMark(180));
writeFileSync(join(publicDir, "icon-192.png"), drawMark(192));
writeFileSync(join(publicDir, "icon-512.png"), drawMark(512));

// Extension
writeFileSync(join(extIcons, "icon16.png"), drawMark(16));
writeFileSync(join(extIcons, "icon48.png"), drawMark(48));
writeFileSync(join(extIcons, "icon128.png"), drawMark(128));

// Copy SVG into extension for popup
const svgPath = join(brandDir, "kryptos-mark.svg");
if (existsSync(svgPath)) {
  writeFileSync(
    join(root, "extension", "icons", "kryptos-mark.svg"),
    readFileSync(svgPath),
  );
}

console.log("Brand assets written → public/ + extension/icons/");
