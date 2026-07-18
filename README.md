# Kryptos

**What stays hidden stays yours.**

Customizable AI privacy layer: **cipher profiles**, local **concealment**, **private memory** anchored on [Midnight](https://midnight.network), and simple **ownership proofs**.

Built for the **MLH Midnight Hackathon — AI Track**.

| | |
|--|--|
| Repo | https://github.com/wheval/kryptos |
| Docs | [`docs/`](./docs/) — product brief, PRD, architecture, MVP plan |
| Stack | Next.js · TypeScript · Compact · Midnight (mock → live) |

---

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Chat** works offline with the **Mock** LLM (Settings → Mock).  
- Optional: add a free [Groq](https://console.groq.com) key in Settings.  
- **Vault** uses **mock chain mode** until Compact + 1AM are wired (see below).

```bash
npm test          # conceal pipeline fixtures
```

---

## Demo script (≤3 min)

1. Open **Profiles** → confirm **Developer** (env + PII).  
2. **Chat** → sample prompt already has fake `.env` + email.  
3. Click **Conceal** → review `[CRYPTO:…]` cryptonyms.  
4. **Conceal & send** (Mock LLM).  
5. **Save reply to vault**.  
6. **Vault** → **Prove ownership** (mock ZK attestation).  
7. New chat → check a vault note under **Inject vault context**.

---

## What privacy means here

| Zone | What happens |
|------|----------------|
| **Local** | Conceal engine, drafts, LLM key, AES-encrypted notes |
| **Model** | Only the **cleaned** prompt (+ notes you inject) — residual leakage possible |
| **Midnight** | `contentCommit`, `profileHash`, `ownerHash` — not plaintext secrets |

We do **not** claim zero leakage to the model. We claim **customizable reduction + user-owned memory + proofs**.

---

## Cipher profiles

- **Developer** — `.env`, API keys, PEM, DB URIs  
- **Customer** — email, phone, customer IDs  
- **Custom** — your word list  

See `lib/conceal/` and `lib/profiles/`.

---

## Midnight contract

Source: `contracts/kryptos-vault/src/kryptos-vault.compact`

Circuits:

- `storeMemory(profileHash, contentCommit, createdAt)`  
- `proveOwnership(entryId)`  
- `ownerCommitment(sk)` via `persistentHash` + domain `kryptos:owner:`

MVP UI uses **mock mode** (`lib/midnight/mock.ts`) so judges can demo without a proof server. Live path: MidSkills leaderboard/locker patterns + 1AM on **preprod**.

```bash
# When Compact is installed:
npm run compact
npm run sync:assets
```

---

## Project layout

```
app/                 # Next.js pages (chat, vault, profiles, settings)
components/
lib/conceal/         # detectors + pipeline
lib/profiles/        # cipher profiles
lib/llm/             # mock + Groq adapters
lib/vault/           # local encrypt + store
lib/midnight/        # mock (live glue next)
contracts/kryptos-vault/
docs/                # PRD + architecture + build plan
```

---

## Devpost blurb

**Title:** Kryptos — Customizable AI privacy + private memory on Midnight  

**One-liner:** Kryptos lets you define what must stay hidden, conceals it before any model sees it, stores allowed memory with Midnight commitments, and proves you own that memory — without publishing the secrets.

**Built with:** Next.js, Compact, Midnight, 1AM (target), MidSkills  

---

## License

MIT (or as declared by the author).
