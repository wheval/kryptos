# Kryptos

**Tagline:** *What the model never sees.* · *Hidden by default. Shared by choice.*

**Not another AI chat wrapper.** Kryptos protects your prompts **inside the tools you already use** (ChatGPT, Claude, Gemini) via a browser extension, powered fundamentally by a **Private AI Memory Vault on the Midnight Network**.

1. **Browser extension** — Auto-redact secrets and PII before they hit centralized AI servers.
2. **Midnight Memory Vault** — The core of the product. Verifiably store context and sealed data on Midnight without exposing it to the chain or the AI.
3. **Dashboard** — Manage your Ciphers (privacy profiles) and interact with your ZK-protected memory.
4. **Dev chat** — Only for testing host API keys locally.

---

## Direct answers

### Mock LLM?

**Removed.** Chat needs a real key: **xAI Grok**, **Groq**, or **Gemini**.

### Are API keys stored securely?

**Hackathon default:** put keys in project **`.env`** (`XAI_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`).  
`/api/chat` uses them **server-side only** — visitors never enter a key; the browser never receives secrets.

Optional session override exists in Settings (memory only) if you need a personal key; host `.env` is preferred when present.

| Feature | Wallet Needed? |
|---------|---------|
| Ciphers + conceal | No |
| Protected chat | No (API key only) |
| On-chain Memory Vault on Midnight | **Yes** (1AM required to interact with the ZK Vault) |

Midnight is the **core ownership and zero-knowledge proof layer**. The extension fundamentally relies on this vault to verify and inject safe, private context into your LLM sessions.

### Is the contract deployed?

**Yes.** The Private Memory Vault contract has been successfully compiled and deployed to the **Midnight Preprod** network.

**Contract Address:**
`7f0cf7519bae10d52d26311784ac512256a9d12d7ded2cf3ad62704704bfa40f`

You can still deploy your own isolated vault instance if needed by connecting 1AM and clicking **Deploy vault** in the app.

### Why did it feel “env-focused”?

Early hackathon sample used a `.env` prompt. The product is **all-round AI privacy**. Presets are now Everyday / Work / Sensitive / Builder (optional) / Custom.

---

## Quick start — Extension Installation (Developer Mode)

Since the extension isn't published to the Chrome Web Store yet, you can install it locally in developer mode:

1. Open Google Chrome or Brave.
2. Navigate to `chrome://extensions`.
3. Toggle on **Developer mode** in the top right corner.
4. Click the **Load unpacked** button.
5. Select the `extension` folder inside this `kryptos` project directory.
6. Open chatgpt.com, claude.ai, or gemini.google.com and look for the green **Kryptos** badge in the input box!

See [extension/README.md](extension/README.md) for deeper technical details.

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
