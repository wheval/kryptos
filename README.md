# Kryptos

**Tagline:** *What the model never sees.* · *Hidden by default. Shared by choice.*

All-round **privacy layer for AI** (chat, work, sensitive topics — not a “.env tool”).

1. **Ciphers** — you define privacy (Everyday, Work, Sensitive, Custom…)
2. **Protected chat** — conceal on-device → **real** LLM (Groq / Gemini free)
3. **Vault** — private memory across sessions
4. **Seals** — proof a privacy profile was applied (local always; Midnight optional)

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

## Quick start

```bash
cd kryptos
npm install
npm run dev
```

1. **Settings** → free [Groq](https://console.groq.com/keys) or [Gemini](https://aistudio.google.com/apikey) key  
2. **Protected chat** → send the sample (client/PII style)  
3. **Ciphers** → tune for your life, not just code  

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
