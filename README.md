# Kryptos

**A privacy layer for the AI tools you already use.** Kryptos is a browser extension that sits inside ChatGPT, Claude and Gemini and strips secrets and personal data out of your prompt before you send it.

<!-- Demo GIF goes here once recorded: ![Kryptos redacting a prompt in ChatGPT](docs/kryptos-demo.gif) -->

```
You type:   Why does my app fail? OPENAI_API_KEY=sk-proj-abc123xyz789 email me at jane@acme.com
AI sees:    Why does my app fail? OPENAI_API_KEY=[KRYPTOS:API_KEY_1] email me at [KRYPTOS:EMAIL_1]
```

Built at a hackathon in July 2026. I've used it every day since.

## What it catches

| Category | Examples |
|---|---|
| API keys | `sk-…`, `sk-ant-…`, `sk-proj-…`, GitHub `ghp_…`, AWS `AKIA…` |
| Tokens and secrets | JWTs, `.env`-style `NAME=value` lines, private key blocks |
| Connection strings | `postgres://`, `mysql://`, `mongodb://`, `redis://` |
| Personal data | Emails, phone numbers (Nigerian, international and US formats), SSNs |
| Your own words | A custom word list, for client names or project codenames |

## How it works

- **It runs entirely in the page.** A content script finds the site's text box and rewrites the prompt when you press Enter or Send. Nothing goes to a Kryptos server, and no API key is needed.
- **It uses numbered placeholders** (`[KRYPTOS:API_KEY_1]`), so the model can still follow your question without seeing the value.
- **It has profiles ("Ciphers")** for different situations: Everyday, Work & business, Sensitive (health, legal, finance) and Builder. Categories can be switched on or off in the popup.
- **The rules are tested** with Vitest (`npm test`).

## Install (developer mode)

1. Open `chrome://extensions` (Chrome, Edge or Brave) and turn on **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder.
3. Open chatgpt.com, claude.ai or gemini.google.com, paste a prompt with an email or key, and press Enter.

## Known limits

- Redaction depends on each site's page structure. When ChatGPT, Claude or Gemini change their UI, the selectors in `extension/content/inject.js` need updating.
- Detection is rule-based, so it catches known formats, not every secret.

---

## Hackathon extra: Midnight memory vault

The hackathon version also stores sensitive context in a private vault on the Midnight Network, using zero-knowledge proofs, so it can be reused without being exposed to the chain or the AI.

## Midnight Memory Vault Deployment

The Private Memory Vault contract has been successfully compiled and deployed to the **Midnight Preprod** network.

**Contract Address:**
`7f0cf7519bae10d52d26311784ac512256a9d12d7ded2cf3ad62704704bfa40f`

You can still deploy your own isolated vault instance if needed by connecting 1AM and clicking **Deploy vault** in the app.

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
