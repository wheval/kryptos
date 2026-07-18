# Kryptos — Decision Log

| Date | Decision | Choice | Rationale |
|------|----------|--------|-----------|
| 2026-07-18 | Product name | **Kryptos** | Greek *kryptós* (hidden); distinctive, crypto-adjacent without coin branding |
| 2026-07-18 | Tagline | *What stays hidden stays yours.* | Privacy + ownership in one line |
| 2026-07-18 | Hackathon surface | **Web app only** | Fastest path for Midnight wallet + vault + proofs demo |
| 2026-07-18 | Product roadmap surfaces | Web → browser extension → desktop | Control center first; capture layers later |
| 2026-07-18 | Privacy model | **Cipher profiles** (Developer / Customer / Custom) | Configurable “what privacy feels like for you” |
| 2026-07-18 | Redaction approach | Rules/regex first; optional local LLM later | Reliable demo without Ollama dependency |
| 2026-07-18 | LLM | Model-agnostic; **Groq + mock fallback** | No Anthropic key; AI-track story is vendor-neutral |
| 2026-07-18 | Midnight role | Memory vault commitments + ownership / profile attestation | Real privacy utility, not decorative chain use |
| 2026-07-18 | Vault content pattern | Local encrypted note + on-chain commitment | Avoid large private blobs; honest privacy model |
| 2026-07-18 | Network | **Preprod** | 1AM faucet + MidSkills tooling |
| 2026-07-18 | Wallet | **1AM** | MidSkills standard |
| 2026-07-18 | Target event | MLH Midnight Hackathon — **AI Track** | Sensitive data without exposing underlying info |
| 2026-07-18 | Repo | https://github.com/wheval/kryptos | Empty at start |
| 2026-07-18 | Rejected names | PrivAI Shield, Cloak, Nyx, Adyton, etc. | User chose Kryptos |
| 2026-07-18 | Rejected architectures | Extension-first, Anthropic-only proxy, full on-chain chat dump | Scope, keys, complexity |
