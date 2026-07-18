# Kryptos — Product Brief

**Status:** draft → ready for hackathon  
**Date:** 2026-07-18  
**Tagline:** What stays hidden stays yours.

## Problem

Developers and professionals paste real work into frontier AI tools every day — `.env` files, API keys, customer emails, deal notes, health or legal fragments. Browser paste guards and one-size PII filters help a little, but they:

1. Are not **customizable** to what *you* consider private  
2. Do not give you **user-owned long-term memory** across sessions  
3. Do not produce **verifiable evidence** that a privacy policy was applied  

The result: either people self-censor (and lose AI leverage) or they leak (and hope for the best).

## Audience

| Primary | Secondary (later) |
|---------|-------------------|
| Developers using Claude / Cursor / ChatGPT for work | Teams needing shared policy + audit |
| Privacy-conscious power users | Compliance-minded SMBs |

## Solution

**Kryptos** is a customizable privacy layer for AI tools:

- **Cipher profiles** — Developer (env/secrets), Customer (PII), Custom (your words & patterns)  
- **Conceal** — Scrub prompts *before* any model sees them; always reviewable  
- **Hidden memory** — Store allowed notes with integrity on **Midnight**; inject only what you permit  
- **Attestation** — Simple ZK proofs of ownership / that a profile was used  

Model-agnostic: demo on free/local models; same path works for Claude/GPT later.

## Why Midnight

Midnight provides programmable privacy: commitments and ownership proofs without publishing plaintext memory. Kryptos uses the chain for **vault integrity + selective proof**, not as a chat host.

## Positioning

> Redaction tools protect one paste.  
> **Kryptos** lets you define privacy, keep private memory, and prove the rules ran.

## Hackathon narrative (MLH Midnight — AI Track)

Build AI that processes sensitive user data **without exposing the underlying information** — conceal sensitive spans, keep memory user-controlled on Midnight, attest policy application.

## Non-goals (now)

- Full confidential inference / zkML  
- Browser extension or desktop agent (roadmap)  
- Team vaults, billing, mobile  
- Claiming zero residual leakage to the model  

## Success (near term)

- Live demo: conceal → chat → vault store/retrieve → prove  
- Honest trust UI (what the model sees vs what stays local vs what is on Midnight)  
- Devpost submission under AI Track  

## Longer product north star

Pro subscription for unlimited vault + advanced profiles; extension + desktop for Claude/Cursor capture; auditor-friendly proof export.
