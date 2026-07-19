# Kryptos browser extension

**Product idea:** don’t build another AI chat. Sit **inside** ChatGPT, Claude, Gemini, Grok, and DeepSeek and conceal secrets/PII before send.

No API keys required for protection — redaction runs fully in the page.

## Install (Chrome / Edge / Brave)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select this `extension/` folder
4. Open [chatgpt.com](https://chatgpt.com), [claude.ai](https://claude.ai), [gemini.google.com](https://gemini.google.com), [grok.com](https://grok.com), or [chat.deepseek.com](https://chat.deepseek.com)
5. Paste a prompt with an email/API key → press Enter (or click the green **Kryptos** badge / popup **Conceal now**)

## Icons

If icons are missing:

```bash
node extension/icons/make-icons.mjs
```

## How it works

| Layer | Role |
|-------|------|
| Content script | Finds the site’s composer, redacts on Enter / Send |
| Popup | Toggle on/off, force conceal, open dashboard |
| Dashboard (`localhost:3000`) | Ciphers, vault, Midnight (core ZK layer) |

## Supported sites

- ChatGPT (`chatgpt.com`, `chat.openai.com`)
- Claude (`claude.ai`)
- Gemini (`gemini.google.com`)
- Grok (`grok.com`)
- DeepSeek (`chat.deepseek.com`)

Site DOMs change often — if redaction stops working, reload the tab after updating selectors in `content/inject.js`.
