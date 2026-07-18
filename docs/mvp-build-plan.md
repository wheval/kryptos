# Kryptos — MVP Build Plan

## Definition of Done (hackathon)

Judge path ≤ 3 minutes:

1. Open web app  
2. Developer profile + paste `.env` + email  
3. See cryptonyms; send to mock/Groq  
4. Save note to vault  
5. Inject vault into next chat  
6. Prove ownership (or mock proof with clear label)  
7. README explains AI Track + Midnight  

## Repo layout

```
kryptos/
├── README.md
├── package.json
├── docs/
├── app/                    # Next.js App Router
├── components/
├── lib/
│   ├── conceal/
│   ├── profiles/
│   ├── llm/
│   ├── vault/
│   └── midnight/
├── contracts/kryptos-vault/
├── scripts/
└── public/
```

## Phases

| Phase | Deliverable | Status target |
|-------|-------------|---------------|
| P0a | Docs | This folder |
| P0b | Next scaffold + dark UI shell | Next |
| P0c | Conceal + profiles + fixtures | Next |
| P0d | LLM mock + Groq | Next |
| P0e | Compact contract source | Next |
| P0f | Midnight glue (or mock mode) | Next |
| P0g | Vault UX + inject | Next |
| P0h | README demo script + Devpost blurbs | Next |

## Demo script

1. Problem: paste secrets into AI  
2. Conceal with Developer profile  
3. Chat  
4. Connect wallet / mock vault  
5. Store + inject  
6. Prove  
7. Close: *Kryptos — what stays hidden stays yours.*

## Devpost

- **Title:** Kryptos — Customizable AI privacy + private memory on Midnight  
- **Track:** AI  
- **Stack:** Next.js, Compact, Midnight.js, 1AM, MidSkills  
- **Honesty:** Model still sees residual cleaned prompt  

## Test plan

- Unit tests for conceal fixtures (vitest)  
- Manual wallet path when available  
- Mock path always green  

## Post-hackathon

Extension → desktop → stronger detectors → paid tiers (see PRD).
