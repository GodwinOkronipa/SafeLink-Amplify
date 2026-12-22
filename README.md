# SafeMeds Africa — Know Before You Take

> **Community-powered medicine safety, Ghana FDA verification, heart & chronic-care consequence checks, and a verified pharmacy & consultation marketplace — built for the AWS Amplify Health Track.**

[![AWS Amplify Gen 3](https://img.shields.io/badge/Hosted_on-AWS_Amplify_Gen_3-FF9900?logo=amazonwebservices&logoColor=white)](https://preview-lcix--safelink-amplify.amplify.app)
[![Managed Postgres](https://img.shields.io/badge/Database-Amplify_PostgreSQL-336791?logo=postgresql&logoColor=white)](https://preview-lcix--safelink-amplify.amplify.app/api/health)
[![Angular 19](https://img.shields.io/badge/Frontend-Angular_19-DD0031?logo=angular&logoColor=white)](https://angular.dev)

- **Live App (AWS Amplify Gen 3 — `eu-north-1`):** https://preview-lcix--safelink-amplify.amplify.app
- **Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb
- **GitHub Repository:** https://github.com/GodwinOkronipa/SafeLink-Amplify

---

## Why SafeMeds Exists

Nearly **500,000 deaths per year** in Sub-Saharan Africa are linked to substandard and falsified medicines (*UNODC*), and roughly **34.6%** of unregistered/unlicensed products fail quality standards. In Ghana, **31%–35% of adults** live with hypertension (*WHO / World Heart Federation*), yet unregistered herbal mixtures and street OTC painkillers have repeatedly been recalled by the Ghana FDA for hiding undeclared steroids and NSAIDs—silently spiking blood pressure and clashing with prescribed heart medications.

### Why Not Just Take a Photo and Ask ChatGPT?
- **Community Memory (PostgreSQL):** Generic AI chats are isolated. SafeMeds turns household and pharmacist reports into live regional safety memory (*Waze for medicine safety*).
- **Ghana FDA & Local Context:** Checks Ghana FDA registration formats (`FDA/SD...`, `FDA/HD...`), tracks local recalls (e.g., *Omama Herbal Mixture*, *Nkoyo / Nnompe Nnompe*), and explains cardiac consequences in **English, Twi, and Ewe**.
- **Family Caregiver Action Loop:** One-tap **Family Check Card** formatted for WhatsApp groups, paired directly with **Pharmacy Council-verified licensed pharmacies and tele-pharmacists**.

---

## Key Features

1. **Check Medicine (Search + Label Photo Scanner + Consequence Lens)**
   - Select a health condition lens (**Heart & Blood Pressure**, **Diabetes**, **Kidney & Liver**, **Pregnancy**, or **General**) with zero login friction.
   - Type any medicine name, herbal remedy, batch #, or Ghana FDA registration number—or upload a packaging photo.
   - Real-time 4-stage NDJSON streaming pipeline (`POST /api/safemeds/check-stream`).
   - Instant English, **Twi**, and **Ewe** consequence explanations + 1-tap **WhatsApp Family Check Card** + safe verified pharmacy recommendations.
2. **Report Medicine (4-Step Community Pharmacovigilance)**
   - Submit unregistered herbal products, loose heat-degraded strips, suspected counterfeit batches, or unexpected adverse reactions directly into **AWS Amplify Gen 3 PostgreSQL** (`public.reports` & `public.indicators`).
   - Direct escalation modal for **Ghana FDA** (Toll-free `0800 151 000`, WhatsApp `055 111 2224`, SMS `4015`).
3. **Safety Radar (Moderated Recalls & Appeals)**
   - Filterable public feed of verified alerts, items under review, and official Ghana FDA references—plus a fair **Manufacturer / Pharmacy Batch Appeal** workflow (`public.appeals`).
4. **For Businesses (Verified Providers Directory & Sustainable Revenue Model)**
   - **Free for families, funded by verified providers:** Licensed pharmacies, tele-pharmacists, clinics, and distributors list FDA-registered products and consultations on transparent monthly tiers (**GHS 250 / 600 / 2,500**).
   - **Editorial Independence Pledge:** Listing fees never buy FDA approval or hide safety warnings; every business requires Pharmacy Council Ghana, HeFRA, or Ghana FDA license verification.
   - Live provider onboarding form persisted to PostgreSQL (`public.business_providers`) and reviewed in the Moderator Console.
5. **Health Academy & Moderator Console**
   - Interactive patient & caregiver lessons with **Twi** and **Ewe** guides and scenario quizzes.
   - Passcode-protected **Moderator Console** for verifying reports, approving business licenses, resolving appeals, and inspecting the audit log.

---

## Tech Stack & AWS Amplify Gen 3 Architecture

- **Hosting & Compute:** AWS Amplify Gen 3 (`amplify.jsonc` + `@aws-amplifygen3/adapter-nodejs`) serving Angular 19 static assets (`dist/safemeds/browser`) and Node.js API routes (`/api/*` via `dist/safemeds/server/server.mjs`).
- **Database:** AWS Amplify Gen 3 **Managed PostgreSQL** (`@aws-amplifygen3/db-js` + `pg`) with versioned SQL migrations in [`migrations/`](migrations/) and Row-Level Security (RLS) enabled on every table.
- **Documentation:**
  - [Architecture & Postgres Schema](docs/ARCHITECTURE.md)
  - [REST & NDJSON API Reference](docs/API.md)
  - [Hackathon Submission & Roadmap](docs/V2_ROADMAP.md)

---

## Quick Start (Local & Deploy)

```bash
# Install dependencies & build
npm install
npm run build

# Run locally (uses JSON fallback when Amplify Postgres env vars are absent)
npm start

# Deploy to AWS Amplify Gen 3 preview (applies SQL migrations automatically)
aws amplifygen3 deploy
```
