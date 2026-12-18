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

## How it works

- **It runs entirely in the page.** A content script finds the site's text box and rewrites the prompt when you press Enter or Send. Nothing goes to a Kryptos server, and no API key is needed.
- **It uses numbered placeholders** (`[KRYPTOS:API_KEY_1]`), so the model can still follow your question without seeing the value.
- **The popup has two switches.** It turns Kryptos on or off and switches secrets and personal data separately. The green badge in the page shows whether it's on.
- **The web dashboard adds profiles ("Ciphers")** for different situations: Everyday, Work & business, Sensitive (health, legal, finance) and Builder, plus a custom word list for client names or project codenames.
- **The rules are tested** with Vitest (`npm test`).

## Install

Kryptos isn't on the Chrome Web Store yet, so you load it in developer mode:

1. Open `chrome://extensions` (Chrome, Edge or Brave) and turn on **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder.
3. Open chatgpt.com, claude.ai or gemini.google.com, look for the green **Kryptos** badge, then paste a prompt with an email or key and press Enter.

More detail on the extension is in [extension/README.md](extension/README.md).

To run the tests:

```bash
npm install
npm test
```

## Known limits

- Redaction depends on each site's page structure. When ChatGPT, Claude or Gemini change their UI, the selectors in `extension/content/inject.js` need updating.
- Detection is rule-based, so it catches known formats, not every secret.
- The Vitest tests cover the rule engine in `lib/conceal`. The extension runs its own copy of the rules in `extension/content/conceal.js`, which the tests don't cover yet.

## Midnight memory vault

The hackathon version also stores sensitive context in a private vault on the Midnight Network, using zero-knowledge proofs. Setup, the deployed contract and the dashboard are in [docs/midnight-vault.md](docs/midnight-vault.md).

## License

MIT.
