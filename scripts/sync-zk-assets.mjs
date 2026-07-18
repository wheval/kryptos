import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "contract/src/managed/kryptos-vault");
const dest = join(root, "public/zk/kryptos-vault");

if (!existsSync(src)) {
  console.warn(
    "[sync:assets] No compiled contract at contract/src/managed/kryptos-vault — run `npm run compact` first.",
  );
  process.exit(0);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
for (const dir of ["keys", "zkir"]) {
  const from = join(src, dir);
  if (existsSync(from)) {
    cpSync(from, join(dest, dir), { recursive: true });
  }
}
console.log("[sync:assets] ZK assets → public/zk/kryptos-vault/");
