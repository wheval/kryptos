# Kryptos — Architecture

**Status:** MVP (hackathon)  
**Updated:** 2026-07-18

## 1. Overview

Kryptos is a **client-side Next.js web app** with:

1. A local **conceal engine** (cipher profiles)  
2. A **model-agnostic LLM adapter**  
3. A **Midnight Compact vault** for memory commitments + ownership proofs  
4. Local encrypted note storage keyed to those commitments  

```
User prompt
    │
    ▼
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│ Cipher      │────▶│ Conceal      │────▶│ Review UI   │
│ profile     │     │ engine       │     │             │
└─────────────┘     └──────────────┘     └──────┬──────┘
                                                 │ cleaned prompt
                     ┌───────────────────────────┼──────────────────┐
                     ▼                           ▼                  ▼
              LLM provider              (+ optional vault     local history
              (Groq/mock)                 context inject)
                                                 │
                     store allowed note          │
                     ▼                           │
              local AES note  ──contentCommit──▶ Midnight vault
                                                 ownerHash + profileHash
```

## 2. Key decisions

| Decision | Choice | Why |
|----------|--------|-----|
| App shape | Single Next.js app + `contracts/` | MidSkills parity; fast |
| Chain content | Commitments, not full chat blobs | Size, honesty, simplicity |
| Note body | Encrypted in localStorage | UX without large private ledger payloads |
| Wallet | 1AM on preprod | Standard MidSkills path |
| LLM | Browser-side adapter | No key custody server |

## 3. Trust boundaries

| Zone | Holds | Adversary model |
|------|-------|-----------------|
| Browser | Raw drafts, LLM key, local secretKey, encrypted notes | Device compromise = full loss (MVP) |
| Conceal engine | Transient plaintext | Local only; no network |
| LLM API | **Concealed** prompt + injected allowed notes | Provider sees residual text |
| Midnight public ledger | entryId, profileHash, contentCommit, ownerHash, timestamp | Public structure |
| Witnesses / private state | secretKey used for ownerCommitment | Not disclosed on-chain |

## 4. Frontend structure

```
app/
  page.tsx              # landing
  chat/page.tsx         # main protected chat
  vault/page.tsx        # list + prove
  profiles/page.tsx     # cipher profiles
  settings/page.tsx     # LLM key + contract address
lib/
  conceal/              # pipeline + detectors
  profiles/             # presets
  llm/                  # adapters
  vault/                # local encrypt + store glue
  midnight/             # session, deploy, circuits
```

## 5. Conceal engine

### Pipeline

1. Normalize input (NFC, line endings)  
2. Run enabled detectors for active profile  
3. Sort matches (longest-first) to avoid overlap bugs  
4. Replace with cryptonyms: `[CRYPTO:ENV_KEY]`, `[CRYPTO:EMAIL]`, …  
5. Emit `{ cleaned, findings[], profileId, profileHash }`  

### Detectors

| Module | Examples |
|--------|----------|
| `env.ts` | `KEY=value`, `sk-…`, `sk-ant-…`, `ghp_`, `AKIA…`, PEM blocks, `mongodb+srv://` |
| `pii.ts` | email, phone (basic E.164-ish), simple SSN-like patterns |
| `custom.ts` | user word list (case-insensitive whole-word where sensible) |

### Modes

- **Review (default):** show findings; user confirms send  
- **Auto:** still show findings but one-click send  
- **Block:** require explicit approve if any High severity finding  

## 6. LLM adapter

```ts
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export interface LlmProvider {
  id: string;
  label: string;
  complete(messages: ChatMessage[]): Promise<string>;
}
```

Implementations:

- `mock` — deterministic delayed replies (always on)  
- `groq` — OpenAI-compatible `https://api.groq.com/openai/v1/chat/completions`  
- Optional later: `gemini`, `ollama`, `anthropic`  

Keys: `localStorage` under `kryptos.llm.*` — never committed.

## 7. Vault data model

### Local (`localStorage`)

```ts
type LocalNote = {
  id: string;           // matches chain entryId when synced
  title: string;
  body: string;         // plaintext only in memory after decrypt
  ciphertext: string;
  iv: string;
  profileId: string;
  profileHash: string;
  contentCommit: string;
  createdAt: number;
  chainEntryId?: string;
};
```

Encryption: AES-GCM; key derived from local 32-byte secret (same secret used for owner commitment witness where practical).

### On-chain (`kryptos-vault.compact`)

```text
struct MemoryEntry {
  profileHash: Bytes<32>
  contentCommit: Bytes<32>
  ownerHash: Bytes<32>
  createdAt: Uint<64>
}

ledger entries: Map<Uint<64>, MemoryEntry>
ledger nextId: Counter
```

**Circuits**

| Circuit | Effect |
|---------|--------|
| `ownerCommitment(sk)` | `persistentHash([pad(32,"kryptos:owner:"), sk])` |
| `storeMemory(profileHash, contentCommit, createdAt)` | writes entry; ownerHash from witness sk |
| `proveOwnership(entryId)` | assert re-derived ownerHash matches; no secret leak |

Optional stretch: `attestSession(profileHash, sessionCommit)`.

### Profile hash

`profileHash = sha256(canonical JSON of profile rules)` (or blake via app crypto) — stored on entry so proofs bind to policy version.

## 8. Midnight integration

Pattern mirrors MidSkills leaderboard/locker:

1. Detect 1AM → `connect('preprod')`  
2. Create providers + proof server URL  
3. Deploy via `createUnprovenDeployTx` + `submitTxAsync` (avoid hanging high-level deploy if known issue)  
4. Persist contract address + private state  
5. Call `storeMemory` / `proveOwnership`  
6. Indexer optional for public entry list; local notes remain source of body  

**Mock mode:** if wallet/proof server unavailable, vault UI uses local-only notes and simulates “proof success” with a banner *“Mock mode — not on-chain”* so demos never hard-fail.

## 9. Security notes

- Residual prompt after conceal may still leak context — label UI honestly  
- Vault notes must be user-authored sanitized content; block save if conceal still finds High secrets in note body (warn)  
- Domain separation strings: `kryptos:owner:`, `kryptos:content:`  
- No secrets in git; `.env.example` only  

## 10. Alternatives rejected

| Alternative | Why not for MVP |
|-------------|-----------------|
| Extension-first | Slow; weaker for wallet/ZK demo |
| Server redaction proxy | Extra trust + hosting |
| Full conversation on private state | Complexity / size |
| Anthropic-only | No key; wrong for track story |

## 11. PR-oriented build slices

1. Docs  
2. Scaffold + conceal + profiles  
3. LLM chat  
4. Contract + compile  
5. Midnight glue + vault UX  
6. Polish / Devpost  

See [mvp-build-plan.md](./mvp-build-plan.md).
