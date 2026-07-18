---
title: Kryptos PRD
status: draft
created: 2026-07-18
updated: 2026-07-18
---

# Kryptos — Product Requirements Document

## 1. Problem & vision

**Problem.** Sensitive work data routinely enters third-party AI systems with little policy control, no user-owned memory layer, and no proof that protections ran.

**Vision.** Kryptos sits between the user and any LLM. Users define what must stay hidden (cipher profiles). Kryptos conceals it, optionally injects allowed private memory from a Midnight-anchored vault, and can attest that a profile was applied.

**MVP positioning.** Practical privacy tool for power users: smart concealment + private on-chain-anchored memory + thin ZK proofs.

## 2. Goals & non-goals

### Goals (hackathon MVP)

- Users can chat with an LLM without sending raw env secrets / basic PII (when profile is on)  
- Users can store and retrieve allowed private context across sessions (local + Midnight commitment)  
- Users can generate a basic ownership / profile attestation proof  
- Demo fits MLH Midnight **AI Track**  

### Non-goals

- Full zkML / confidential model inference  
- Browser extension, Tauri desktop, mobile  
- Team collaboration, SSO, billing  
- Perfect PII recall (always human review)  
- Hosted proxy that holds user API keys  

## 3. Personas

| Persona | Need |
|---------|------|
| **Dev power user** | Paste logs/config without leaking keys |
| **Client-facing pro** | Use AI on notes without leaking customer contact data |
| **Auditor (later)** | Evidence a policy was applied to a session |

## 4. User journeys

### UJ-1 Protected chat

1. User selects cipher profile (Developer / Customer / Custom)  
2. Pastes prompt containing secrets/PII  
3. Kryptos conceals matches → shows findings + cleaned text  
4. User reviews and sends  
5. Only cleaned text goes to LLM  
6. Optional: save a sanitized note to vault  

### UJ-2 Private memory

1. User has prior vault entries  
2. Enables “inject vault context”  
3. Kryptos attaches allowed note bodies (local decrypt) to the prompt after conceal  
4. LLM answers with private context, without writing secrets to the chain  

### UJ-3 Attestation

1. User opens Vault / Prove  
2. Selects an entry  
3. Runs `proveOwnership` (ZK) via 1AM wallet  
4. UI shows success attestation  

## 5. Functional requirements

| ID | Requirement | Priority | Hackathon |
|----|-------------|----------|-----------|
| FR-01 | Cipher profiles: Developer, Customer, Custom (word list) | P0 | Yes |
| FR-02 | Conceal pipeline with review before send | P0 | Yes |
| FR-03 | Env/secrets detectors (dotenv, API keys, PEM, common tokens) | P0 | Yes |
| FR-04 | Customer/PII detectors (email, phone, basic patterns) | P0 | Yes |
| FR-05 | Manual cryptonym override (highlight → redact) | P1 | Stretch |
| FR-06 | Model-agnostic chat; default Groq or mock | P0 | Yes |
| FR-07 | Memory vault store (allowed notes; no raw secrets by default) | P0 | Yes |
| FR-08 | Memory retrieve + context inject | P0 | Yes |
| FR-09 | Ownership proof on Midnight; optional profile hash on entry | P0 | Yes |
| FR-10 | Dashboard: chat, profiles, vault list, settings | P0 | Yes |
| FR-11 | Local session history | P1 | Local only |
| FR-12 | Browser extension | P2 | No |
| FR-13 | Desktop env/folder protect | P2 | No |
| FR-14 | Official Anthropic adapter | P2 | Stub only |
| FR-15 | Billing / teams | P3 | No |

## 6. Non-functional requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | Client-side first: LLM API keys stay in browser localStorage/session; no required backend |
| NFR-02 | Never store raw detected secrets into vault by default |
| NFR-03 | Trust labels in UI: model sees / local only / Midnight |
| NFR-04 | Do not market as “zero leakage” |
| NFR-05 | Chrome + 1AM wallet supported for Midnight flows |
| NFR-06 | Conceal pipeline must run offline (no network) |
| NFR-07 | English UI for MVP |

## 7. Success metrics

| Horizon | Metric |
|---------|--------|
| Hackathon | Demo path UJ-1→3 works; Devpost + short video |
| Product | 50–100 closed-beta users; fixture-based detector recall on seed set |

**Counter-metrics:** false-positive rate on fixtures; time-to-first-send should stay low; users must not disable review permanently by default.

## 8. Assumptions

- `[ASSUMPTION]` Default LLM: Groq OpenAI-compatible API + **mock** fallback  
- `[ASSUMPTION]` Network: Midnight **preprod**  
- `[ASSUMPTION]` Solo builder; npm; Next.js App Router  
- `[ASSUMPTION]` Proof server available locally for ZK circuits  

## 9. Risks

| Risk | Mitigation |
|------|------------|
| Detector misses | Review UI + manual path + honest copy |
| Preprod/ZK flaky | Mock vault mode + video backup |
| No LLM key | Mock provider always available |
| Scope creep | FR-12+ frozen for hackathon |

## 10. Roadmap (post-MVP)

1. Browser extension (paste intercept on Claude/ChatGPT)  
2. Desktop companion (`.env` watch)  
3. Stronger detectors + optional Ollama  
4. Claude/GPT production adapters  
5. Richer attestations + export  
6. Pro / team tiers  

## 11. Open questions

- Exact free LLM provider key availability for live demo  
- Whether to ship pre-deployed contract address on preprod for judges  

See also: [architecture.md](./architecture.md), [mvp-build-plan.md](./mvp-build-plan.md), [decision-log.md](./decision-log.md).
