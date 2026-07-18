/**
 * Copy compiled ZK keys from contract build → public/zk/kryptos-vault
 * Run after `npm run compact` succeeds with real Compact compiler.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const src = path.join(
  root,
  "contracts/kryptos-vault/src/managed/kryptos-vault"
);
const dest = path.join(root, "public/zk/kryptos-vault");

if (!fs.existsSync(src)) {
  console.log("No managed output yet — skip sync. Compile Compact first.");
  process.exit(0);
}

fs.mkdirSync(dest, { recursive: true });
fs.cpSync(src, dest, { recursive: true });
console.log("Synced ZK assets → public/zk/kryptos-vault");
