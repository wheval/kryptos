# Kryptos

**Tagline:** *What the model never sees.* · *Hidden by default. Shared by choice.*

**Not another AI chat wrapper.** Kryptos protects prompts **inside the tools you already use** (ChatGPT, Claude, Gemini web) via a browser extension, plus an optional dashboard for ciphers / vault / Midnight.

1. **Browser extension** — redact secrets/PII on ChatGPT, Claude, Gemini before send (no API key)
2. **Ciphers** — privacy profiles (dashboard)
3. **Vault / Seals** — private memory + optional Midnight proofs
4. **Dev chat** — only for testing host API keys (not the product surface)

---

## Direct answers

### Mock LLM?

**Removed.** Chat needs a real key: **xAI Grok**, **Groq**, or **Gemini**.

### Are API keys stored securely?

**Hackathon default:** put keys in project **`.env`** (`XAI_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`).  
`/api/chat` uses them **server-side only** — visitors never enter a key; the browser never receives secrets.

Optional session override exists in Settings (memory only) if you need a personal key; host `.env` is preferred when present.

### Do users need a wallet?

| Feature | Wallet? |
|---------|---------|
| Ciphers + conceal | No |
| Protected chat | No (API key only) |
| Local vault + local seals | No |
| On-chain memory / seal on Midnight | **Yes** (1AM), after you deploy |

Daily product = AI privacy without web3. Midnight is the **optional** ownership/proof layer.

### Is the contract deployed?

**No.** Only source exists:

`contract/src/kryptos-vault.compact`

You (or the demo host) must: install Compact → compile → sync ZK assets → Connect 1AM → **Deploy vault** in the app.

### Why did it feel “env-focused”?

Early hackathon sample used a `.env` prompt. The product is **all-round AI privacy**. Presets are now Everyday / Work / Sensitive / Builder (optional) / Custom.

---

## Quick start — extension (real product)

```bash
# optional icons
node extension/icons/make-icons.mjs
```

1. Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → `kryptos/extension`
2. Open chatgpt.com / claude.ai / gemini.google.com
3. Paste sensitive text → Enter (or click the green **Kryptos** badge)

See [extension/README.md](extension/README.md).

## Optional dashboard

```bash
cd kryptos
npm install
npm run dev
```

Host API keys live in `.env` (server-only) for the optional test chat. Prefer `LLM_PROVIDER=xai` or `groq` — Gemini free tier 429s easily.

---

## Get Compact (for on-chain later)

**Git Bash / WSL / macOS / Linux:**

```bash
curl --proto '=https' --tlsv1.2 -LsSf \
  https://github.com/midnightntwrk/compact/releases/latest/download/compact-installer.sh | sh

# refresh PATH (adjust for your shell)
export PATH="$HOME/.compact/bin:$PATH"
# or: source ~/.bashrc / ~/.zshrc

compact update
compact --version
```

**Windows (PowerShell):** use **WSL** or **Git Bash** for the installer above. Native Windows support may vary — WSL is the reliable path.

Then:

```bash
npm run compact
npm run sync:assets
npm run dev
```

Vault → Connect 1AM (preprod) → Deploy vault.

Also see: [Midnight docs](https://docs.midnight.network) · [1AM wallet](https://1am.dev)

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | App at http://localhost:3000 |
| `npm test` | Conceal unit tests |
| `npm run compact` | Compile Compact (needs `compact` CLI) |
| `npm run sync:assets` | ZK keys → `public/zk/kryptos-vault` |

---

## License

MIT — hackathon demo.
