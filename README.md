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
| API keys | OpenAI, Anthropic, GitHub, GitLab, Stripe, **Paystack**, **Flutterwave**, Google, Slack, AWS, SendGrid, npm, Hugging Face, Twilio, `Bearer` tokens |
| Secrets in config | `JWT_SECRET=…`, `"client_secret": "…"`, `password: …` in env, JSON, YAML and code, plus "my password is …" in plain English. `NODE_ENV=production` and `PORT=3000` are left alone |
| Credential URLs | `postgres://user:PASSWORD@host`: only the password is hidden, so the model can still help with the host and database |
| Private keys and JWTs | RSA, EC, OpenSSH, PGP key blocks; `eyJ…` tokens |
| Personal data | Emails, phone numbers (Nigerian, international, North American), cards (Luhn-checked), SSNs, **BVN/NIN**, **Nigerian bank account numbers** (only when banking words are nearby), public IPs |
| Your own words | A custom word list, for client names or project codenames |

## How it works

- **Paste is redacted before it lands.** Paste an `.env` or a log into ChatGPT and the secrets are replaced before the page ever sees them.
- **Send is checked again.** Anything typed by hand is redacted when you press Enter or Send.
- **Same value, same placeholder.** `ada@acme.io` is `[KRYPTOS:EMAIL_1]` every time in a conversation, so the model can still reason about it.
- **Real values come back on your screen.** When the reply mentions `[KRYPTOS:EMAIL_1]`, Kryptos shows `ada@acme.io` in its place, locally. The model never had it. Turn this off in the popup if you'd rather see placeholders.
- **Nothing leaves your browser.** The placeholder map lives in `chrome.storage.session`: extension-only, in memory, gone when the browser closes. No server, no API key.

The engine is one TypeScript module (`lib/conceal`), used by the web app and bundled into the extension with `npm run build:extension`.

## How well it works

`npm run eval` runs the engine over a labelled set of 100 prompts (`eval/corpus.ts`): 65 sensitive values hidden in realistic prompts (stack traces, `.env` files, emails, WhatsApp-style messages), plus 40 clean prompts full of things that look sensitive but aren't (versions, git SHAs, UUIDs, timestamps, ports, `127.0.0.1`).

| | Caught | Precision | Clean prompts touched |
|---|---|---|---|
| v1 (hackathon) | 47/65 (72%) | 71% | 8/40 |
| v2 | 65/65 (100%) | 100% | 0/40 |

Those numbers come from a set the rules were tuned against, so treat them as a regression check. For an honest figure, see below. Every fake secret in the corpus is generated at runtime, so the repo holds no real keys.

### On data it has never seen

Measured with [ai4privacy](https://huggingface.co/ai4privacy)'s labelled synthetic datasets (English validation splits). The `pii-masking-300k` set was held out: no detector was changed while looking at it. Data isn't included (non-commercial licence); see `eval/external.ts` for how to run it.

| Held out: pii-masking-300k, 7,946 texts | Caught |
|---|---|
| Emails | 98.9% |
| Phone numbers | 63.7% |
| Government / social numbers | 55.7% |
| IP addresses | 49.1% |
| Passwords | 33.3% |
| **Precision** (redactions that were really sensitive) | **97.5%** |

So: when Kryptos redacts something, it's almost always right. It still misses a lot of unusually formatted phone numbers, IPv6 addresses, and passwords with no label next to them. It doesn't try to catch names, addresses or dates yet, which is the biggest gap.

## Install (developer mode)

1. Run `npm install && npm run build:extension`.
2. Open `chrome://extensions` (Chrome, Edge or Brave) and turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Open chatgpt.com, claude.ai or gemini.google.com, paste a prompt with an email or key, and press Enter.

To try it without an AI site, serve `extension/` locally and open `dev/harness.html`.

## Known limits

- Redaction depends on each site's page structure. When ChatGPT, Claude or Gemini change their UI, the selectors in `extension/content/inject.js` need updating.
- Detection is rule-based: it catches known formats and labelled secrets, not every secret. A random password with no label around it will get through.
- Typed text sits in the page until you press Send. Pasted text never does.
- Restored values are shown in the page, which the site's own scripts can read, just as they could read what you typed. Turn restore off if that matters to you.
- File uploads are not redacted yet.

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
| `npm run eval` | Score the engine against the labelled prompt set |
| `npx tsx eval/external.ts <file>` | Score against an ai4privacy dataset you downloaded |
| `npm run build:extension` | Bundle `lib/conceal` into `extension/content/conceal.js` |
| `npm run compact` | Compile Compact (needs `compact` CLI) |
| `npm run sync:assets` | ZK keys → `public/zk/kryptos-vault` |

---

## License

MIT — hackathon demo.
