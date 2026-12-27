# SafeMeds Africa — Know Before You Take

> **Community-powered medicine safety, Ghana FDA verification, heart & chronic-care consequence checks, an Amazon Bedrock Safety Agent, and a verified pharmacy Partner directory — built on AWS Amplify Gen 3 for the `#social-good` (Health) category.**

[![AWS Amplify Gen 3](https://img.shields.io/badge/Hosted_on-AWS_Amplify_Gen_3-FF9900?logo=amazonwebservices&logoColor=white)](https://preview-lcix--safelink-amplify.amplify.app)
[![Managed Postgres](https://img.shields.io/badge/Database-Amplify_PostgreSQL-336791?logo=postgresql&logoColor=white)](https://preview-lcix--safelink-amplify.amplify.app/api/health)
[![Amazon Bedrock](https://img.shields.io/badge/AI_Agent-Amazon_Bedrock-232F3E?logo=amazonwebservices&logoColor=white)](server/safemeds-agent.js)
[![Angular 19](https://img.shields.io/badge/Frontend-Angular_19-DD0031?logo=angular&logoColor=white)](https://angular.dev)

- **Category Tag:** `#social-good` (Health)
- **Live App (AWS Amplify Gen 3 — `eu-north-1`):** https://preview-lcix--safelink-amplify.amplify.app
- **GitHub Repository:** https://github.com/GodwinOkronipa/SafeLink-Amplify
- **Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb
- **Submission Article (500+ words):** [`docs/SUBMISSION_ARTICLE.md`](docs/SUBMISSION_ARTICLE.md)
- **Demo Video Script (< 3 min):** [`docs/DEMO_VIDEO_SCRIPT.md`](docs/DEMO_VIDEO_SCRIPT.md)
- **Submission Checklist:** [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md)

---

## Why SafeMeds Exists

Nearly **500,000 deaths per year** in Sub-Saharan Africa are linked to substandard and falsified medicines (*UNODC*), and roughly **34.6%** of unregistered/unlicensed products fail quality standards. In Ghana, **31%–35% of adults** live with hypertension (*WHO / World Heart Federation*), yet unregistered herbal mixtures and street painkillers have repeatedly been recalled by the Ghana FDA for hiding undeclared steroids and NSAIDs—silently spiking blood pressure and clashing with prescribed heart medications.

### Why Not Just Take a Photo and Ask ChatGPT?
- **Shared Community Memory (PostgreSQL):** Generic AI chats are isolated. SafeMeds turns household and pharmacist reports into live regional safety memory (*Waze for medicine safety*).
- **Agentic Local Verification (Amazon Bedrock):** Our bounded tool-calling Safety Agent investigates Ghana FDA registration formats (`FDA/SD...`, `FDA/HD...`), queries PostgreSQL recalls, checks condition risks in **English, Twi, and Ewe**, and matches verified local pharmacists.
- **Elder-Friendly Caregiver Loop:** Calm, high-contrast ivory & emerald UI with a top-right mobile menu drawer, 4 plain-language FAQs, 1-tap **WhatsApp Family Check Card**, and **Pharmacy Council-verified Partners** you can call immediately.

---

## Architecture (AWS Amplify Gen 3 + PostgreSQL + Amazon Bedrock)

```mermaid
flowchart LR
    U["Patient / Elderly Parent / Caregiver"] --> AMP["AWS Amplify Gen 3<br/>(Free Tier Hosting & WAF)"]
    AMP -->|"Static SPA (/*)"| SPA["Angular 19 Frontend<br/>dist/safemeds/browser"]
    AMP -->|"API Compute (/api/*)"| API["Node.js Server Adapter<br/>dist/safemeds/server/server.mjs"]
    API --> AGENT["Amazon Bedrock Safety Agent<br/>server/safemeds-agent.js<br/>(Nova Lite · max 4 steps)"]
    AGENT -->|"Tool 1 & 4"| STORE["Moderated Store<br/>server/safemeds-store.js"]
    AGENT -->|"Tool 2 & 3"| ENG["Medicine & Consequence Engine<br/>server/safemeds-engine.js"]
    STORE -->|"@aws-amplifygen3/db-js (RLS)"| PG[("AWS Amplify Gen 3<br/>Managed PostgreSQL")]
```

### Passwordless Amazon Bedrock Safety Agent (`server/safemeds-agent.js`)
Uses AWS Amplify Gen 3's passwordless Bedrock integration (`BEDROCK_REGION` / `BEDROCK_MODEL_ID`, default `eu.amazon.nova-lite-v1:0`, zero static AWS keys) with four grounded tools:
1. `lookup_community_alerts` — Queries live PostgreSQL for Ghana FDA recalls & family reports.
2. `inspect_label_heuristics` — Evaluates `FDA/SD` & `FDA/HD` format, NSAID/steroid clues & miracle-cure claims.
3. `check_condition_interactions` — Maps risks to Heart & BP, Diabetes, Kidney, Pregnancy, or General.
4. `find_verified_partners` — Queries live PostgreSQL for PCG / HeFRA-verified Partners.

**Cost & Safety Guardrails:** Max 4 tool iterations, `maxTokens: 650`, 15s timeout, per-IP rate limiting (`25 checks / 15 min`), and graceful deterministic fallback whenever Bedrock is unreachable or unconfigured.

---

## Key Features

1. **Check Medicine (Search + Photo Upload + Consequence Lens)** — Zero-login checks across **Heart & BP**, **Diabetes**, **Kidney**, **Pregnancy**, or **General** with 4-stage NDJSON streaming (`POST /api/safemeds/check-stream`), English/Twi/Ewe guidance, English read-aloud, 1-tap **WhatsApp Family Check Card**, and a collapsible **Safety details reviewed** accordion showing the subtle agent trace.
2. **Updates (Moderated Community Feed & Appeals)** — Filterable recalls, items under review, Ghana FDA references, and manufacturer/pharmacy batch appeals (`public.appeals`).
3. **Report Medicine** — 4-step pharmacovigilance form persisted to PostgreSQL (`public.reports` & `public.indicators`) + direct **Ghana FDA** escalation (`0800 151 000`, WhatsApp `055 111 2224`, SMS `4015`).
4. **Partners (Verified Pharmacies & Sustainable Model)** — Free for families, supported by transparent monthly plans (**GHS 250 / 600 / 2,500**) under an Editorial Independence Pledge. Includes Call, Request Consult (WhatsApp copy), Share, category filters, and live onboarding (`public.business_providers`).
5. **Health Academy & Moderator Console** — Practical patient guides, Twi/Ewe checklists, scenario quizzes, and passcode-protected moderation queue.

---

## Agent Toolkit Proof

This project was built using the **`aws-amplify` skill** from the **Agent Toolkit for AWS**, installed directly in this repository at [`.agents/skills/aws-amplify/SKILL.md`](.agents/skills/aws-amplify/SKILL.md):

```powershell
# Installed via:
npx skills add aws/agent-toolkit-for-aws/skills

# Verify available AWS Agent Toolkit skills:
aws agent-toolkit list-available-skills --region us-east-1
```

---

## Estimated Running Costs

| Service | Pilot Cost | Notes |
|---|---|---|
| **AWS Amplify Gen 3 Hosting & API** | **$0 / month** | Amplify Free Tier |
| **Amplify Managed PostgreSQL** | **$0 / month** | Amplify Free Tier allocation |
| **Amazon Bedrock (Nova Lite)** | **~$0.15–$0.30 / 1,000 checks** | Pay-per-token (`~$0.06/M` in, `~$0.24/M` out); capped at `650` output tokens; **$0** with AWS sign-up credits |

---

## Quick Start (Local & Deploy)

```powershell
# 1. Install dependencies & build
npm install
npm run build

# 2. Run locally (uses JSON fallback when Amplify Postgres / Bedrock env vars are absent)
npm start

# 3. Connect passwordless Amazon Bedrock integration (Amplify Gen 3 preview)
aws bedrock list-inference-profiles --type-equals SYSTEM_DEFINED --region eu-north-1
aws amplifygen3 integration connect bedrock --name safemeds_ai --app safelink-amplify --env preview --arn <nova-lite-profile-arn>

# 4. Deploy to AWS Amplify Gen 3 preview (applies SQL migrations automatically)
aws amplifygen3 deploy
```

### Documentation
- [Submission Article (500+ words)](docs/SUBMISSION_ARTICLE.md)
- [Demo Video Script (< 3 min)](docs/DEMO_VIDEO_SCRIPT.md)
- [Submission Checklist](docs/SUBMISSION_CHECKLIST.md)
- [Architecture & Postgres Schema](docs/ARCHITECTURE.md)
- [REST & NDJSON API Reference](docs/API.md)
- [Roadmap](docs/V2_ROADMAP.md)
- [Brand Identity & Design System](docs/DESIGN.md)

---

## License

Licensed under the **MIT License** (OSI-approved) — see [`LICENSE`](LICENSE) for full details.
