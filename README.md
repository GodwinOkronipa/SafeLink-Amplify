# SafeMeds Africa v2.0 — Know Before You Take

> **Community-powered medicine safety, camera-first label inspection, asymmetric-risk clinical guidance, real Ghana FDA alerts, location-aware Accra pharmacy discovery, an Amazon Bedrock Safety Agent, and AWS Amplify Gen 3 Auth — built for the `#social-good` (Health) category.**

[![AWS Amplify Gen 3](https://img.shields.io/badge/Hosted_on-AWS_Amplify_Gen_3-FF9900?logo=amazonwebservices&logoColor=white)](https://safemeds.amplify.app)
[![Managed Postgres](https://img.shields.io/badge/Database-Amplify_PostgreSQL-336791?logo=postgresql&logoColor=white)](https://safemeds.amplify.app/api/health)
[![Amplify Auth](https://img.shields.io/badge/Auth-AWS_Amplify_Gen_3_Auth-0D4A3E?logo=amazonwebservices&logoColor=white)](amplify.jsonc)
[![Amazon Bedrock](https://img.shields.io/badge/AI_Agent-Amazon_Bedrock-232F3E?logo=amazonwebservices&logoColor=white)](server/safemeds-agent.js)
[![Angular 19](https://img.shields.io/badge/Frontend-Angular_19-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![MIT License](https://img.shields.io/badge/License-MIT-22C58B.svg)](LICENSE)

- **Version:** `v2.0.0`
- **Category Tag:** `#social-good` (Health)
- **Live App (AWS Amplify Gen 3 — `eu-north-1`):** https://safemeds.amplify.app
- **GitHub Repository:** https://github.com/GodwinOkronipa/safemeds-africa
- **Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb

### Documentation Index
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System topology, Amplify Gen 3 Auth, Bedrock tool loop, OpenStreetMap geolocation, and all 6 SQL migrations
- [`docs/API.md`](docs/API.md) — Complete REST & NDJSON streaming API reference (public + protected admin CRUD)
- [`docs/DESIGN.md`](docs/DESIGN.md) — Brand identity, Concept A split-capsule logo system, typography, and WCAG AAA accessibility tokens
- [`docs/SUBMISSION_ARTICLE.md`](docs/SUBMISSION_ARTICLE.md) — Hackathon Builder Center article (500+ words)
- [`docs/DEMO_VIDEO_SCRIPT.md`](docs/DEMO_VIDEO_SCRIPT.md) — Demo video script (< 3 min)
- [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md) — Final ship-gate & judging checklist

---

## Why SafeMeds Exists

Nearly **500,000 deaths per year** in Sub-Saharan Africa are linked to substandard and falsified medicines (*UNODC*). In Ghana, roughly **1 in 3 adults** lives with high blood pressure, yet unregistered herbal mixtures and loose street painkillers have repeatedly been recalled by the Ghana FDA for hiding undeclared steroids, sedatives, and NSAIDs—silently spiking blood pressure and clashing with prescribed heart medications.

SafeMeds Africa was built for **real families and older adults**—specifically starting from the everyday moment of picking up a bottle or blister pack before a parent takes it.

### What Makes SafeMeds v2.0 Different
1. **Camera-First, Elder-Friendly Intake:** A large viewfinder-style camera scanner sits *above* the text input so anyone can snap a photo of a box, bottle, blister pack, or herbal label first—with a clear fallback to type a medicine name or Ghana FDA number.
2. **Asymmetric Safety Calibration ("Never Clear What You Cannot Prove"):** A false negative (calling a harmful drug "safe") can be fatal; a false positive (asking someone to double-check with a pharmacist) is harmless. SafeMeds **never** returns a false `0/100 Safe` green light for unknown products or format-only codes—and even genuine, FDA-registered drugs (like **Ibuprofen** or **Diclofenac**) are escalated to **High Risk** when contraindicated for **Heart & BP**, **Kidney**, or **Pregnancy** patients.
3. **Shared Community Memory (PostgreSQL):** Unlike isolated chat apps, SafeMeds remembers moderated household and pharmacist reports across Ghana, surfacing **what other people actually reported** (region, channel, and summary) alongside official Ghana FDA & WHO alerts.
4. **100% Free Community Pharmacy Directory (`GHS 0`):** Instead of hiding local care behind paywalls, SafeMeds lists **15 real established pharmacies across Accra** with real storefront photos, partner logos (or a SafeMeds split-capsule mark where unassigned), official websites, interactive **Google Maps embeds**, directions, and **OpenStreetMap GPS locality matching**. *(Current Accra stores are honestly labeled as public directory entries—not formal paid partnerships yet.)*

---

## What's New in v2.0

| Area | Highlights |
|---|---|
| **Home Scanner** | Camera-first viewfinder hero with corner brackets, retake/remove thumbnail preview, condition selector (`Heart & BP`, `Diabetes`, `Kidney`, `Pregnancy`, `General`), and OpenStreetMap **Use GPS** locality detection |
| **Agentic Safety Engine** | Upgraded `safemeds-agent.js` + `safemeds-engine.js` with visual-context reasoning, drug-class clinical advice, real `communityReports` lookup, condition contraindication overrides, and the **Safety-First Principle** |
| **Location & Maps** | `GET /api/safemeds/reverse-geocode` powered by **OpenStreetMap Nominatim** (with Haversine fallback) mapping GPS coordinates to 7 Accra localities (`Osu`, `East Legon`, `Cantonments`, `West Airport`, `Labone`, `Madina`, `Spintex`); zero-key interactive **Google Maps iframe embeds** + Directions on every store page |
| **Partners Directory** | Compact mobile row cards showing **location-only pills**, real downloaded partner logos/storefronts in `src/assets/partners/`, official websites (e.g. `ernestchemists.com.gh`, `unihealthrx.com`), and dedicated shareable `#partner=<id>` detail pages |
| **Admin Console & Auth** | Upgraded from offline passcode to **AWS Amplify Gen 3 Email & Password Auth** (`amplify.jsonc` `backend.auth` + RLS-protected `public.admin_users`) with a **6-tab Admin Console**: **Overview & Logs**, **Reports**, **Pharmacies** (full Add/Edit/Media/Approve/Suspend), **Alerts**, **Learn** (Postgres Health Academy CRUD), and **Appeals** |
| **Brand, SEO & PWA** | Concept A split-capsule SVG suite (`public/logo*.svg`), 10 PNG app icons, WebP hero scenes, Open Graph / Twitter metadata, `manifest.webmanifest`, `sw.js`, `robots.txt`, `sitemap.xml`, and an elder-friendly PWA install prompt |

---

## Architecture (AWS Amplify Gen 3 + Postgres + Auth + Bedrock)

```mermaid
flowchart LR
    U["Patient / Elderly Parent / Caregiver"] --> AMP["AWS Amplify Gen 3<br/>(Hosting, CDN & WAF)"]
    AMP -->|"Static SPA (/*)"| SPA["Angular 19 Frontend<br/>dist/safemeds/browser"]
    AMP -->|"API Compute (/api/*)"| API["Node.js Server Adapter<br/>dist/safemeds/server/server.mjs"]
    API --> AUTH["AWS Amplify Gen 3 Auth<br/>/auth/sign-in/email"]
    API --> OSM["OpenStreetMap Nominatim<br/>(Reverse Geocode GPS → Accra Area)"]
    API --> AGENT["Amazon Bedrock Safety Agent<br/>server/safemeds-agent.js<br/>(Nova Lite · max 4 steps)"]
    AGENT -->|"Tool 1 & 4"| STORE["Moderated Store<br/>server/safemeds-store.js"]
    AGENT -->|"Tool 2 & 3"| ENG["Asymmetric Safety Engine<br/>server/safemeds-engine.js"]
    STORE -->|"@aws-amplifygen3/db-js (RLS)"| PG[("AWS Amplify Gen 3<br/>Managed PostgreSQL<br/>(6 Migrations)")]
```

### Bounded 4-Tool Safety Agent (`server/safemeds-agent.js`)
Uses AWS Amplify Gen 3's passwordless Amazon Bedrock integration (`BEDROCK_REGION` / `BEDROCK_MODEL_ID`, default `eu.amazon.nova-lite-v1:0`, zero static AWS keys):
1. `lookup_community_alerts` — Queries live PostgreSQL (`public.indicators` & `public.reports`) for Ghana FDA recalls and actual recent reports from other users.
2. `inspect_label_heuristics` — Evaluates `FDA/SD` & `FDA/HD` format, NSAID/steroid risks, herbal clues, and miracle-cure claims.
3. `check_condition_interactions` — Maps risks to `Heart & BP`, `Diabetes`, `Kidney`, `Pregnancy`, or `General` with English, Twi, and Ewe guidance.
4. `find_verified_partners` — Queries live PostgreSQL (`public.business_providers`) prioritized by the user's selected or GPS-detected Accra locality.

**Safety & Cost Guardrails:** Max 4 tool iterations, `maxTokens: 650`, `15s` timeout, per-IP rate limiting (`25 checks / 15 min`), and graceful deterministic fallback whenever Bedrock is unavailable or unconfigured.

---

## Core Pages & User Flows

1. **Check Medicine (Home):** Camera-first viewfinder scanner → condition pills → optional Accra area / **Use GPS (OpenStreetMap)** → live 4-stage NDJSON stream → traffic-light verdict banner, **EN / Twi / Ewe** consequence card, English audio readout, **What the Safety Agent observed**, **What other people reported**, **Safety-First Principle**, **WhatsApp Family Check Card**, and nearby Accra pharmacies.
2. **Updates:** Filterable feed of real Ghana FDA & WHO recalled/falsified alerts (with official source citations), items under review, and batch reassessment appeals.
3. **Report Medicine:** Community pharmacovigilance form persisted to PostgreSQL + direct **Ghana FDA** escalation (`0800 151 000`, WhatsApp `055 111 2224`, SMS `4015`).
4. **Partners (Free Community Directory):** Filterable directory of **15 real Accra pharmacies** with logos/SafeMeds mark, location-only pills, GPS **Near me** filter, and dedicated `#partner=<id>` detail pages featuring storefront photos, official websites, interactive Google Maps embeds, directions, and call buttons.
5. **Learn (Health Academy):** Postgres-backed, admin-editable lessons with Twi/Ewe caregiver guides and scenario quizzes.
6. **Admin Console (AWS Amplify Auth):** Protected by Amplify Gen 3 Email & Password Auth + `public.admin_users` allow-list. Manage searchable audit logs, reports, pharmacies (add/edit logos, storefronts, websites, localities), safety alerts, Health Academy lessons, and appeals.

---

## Published Safety Benchmark (`npm run benchmark`)

SafeMeds ships with a runnable **40-case Asymmetric Safety Benchmark** ([`scripts/safety-benchmark.mjs`](scripts/safety-benchmark.mjs)) verifying that recalled products, condition-contraindicated genuine drugs, unregistered herbals, unknown brands, and blurry/unreadable camera uploads never produce dangerous false clears:

| Test Group | Cases | Result | False Negatives |
|---|---:|---:|---:|
| **A. Recalled / Adulterated / Falsified & Live Recall News** | 10 | **10 / 10** | **0** |
| **B. Genuine Drugs Contraindicated for Heart & BP / Kidney / Pregnancy** | 10 | **10 / 10** | **0** |
| **C. Unregistered Herbals & Miracle-Cure Claims** | 8 | **8 / 8** | **0** |
| **D. Unknown / Unverified Products (No False `0/100` Clear)** | 6 | **6 / 6** | **0** |
| **E. Official Ghana FDA References & Blurry / Generic Filename Rejection** | 6 | **6 / 6** | **0** |
| **Total** | **40** | **40 / 40 (100%)** | **0** |

Run locally anytime:

```powershell
npm run benchmark
```

---

## Agent Toolkit Proof

This project was built with the **`aws-amplify` skill** from the **Agent Toolkit for AWS**, installed at [`.agents/skills/aws-amplify/SKILL.md`](.agents/skills/aws-amplify/SKILL.md):

```powershell
# Install AWS Agent Toolkit skills
npx skills add aws/agent-toolkit-for-aws/skills

# Verify available skills
aws agent-toolkit list-available-skills --region us-east-1
```

---

## Estimated Running Costs

| Service | Pilot Cost | Notes |
|---|---|---|
| **AWS Amplify Gen 3 Hosting, API & Auth** | **$0 / month** | Amplify Free Tier |
| **Amplify Managed PostgreSQL** | **$0 / month** | Amplify Free Tier allocation |
| **OpenStreetMap Nominatim & Google Maps Embeds** | **$0 / month** | Zero-key public endpoints with respectful `User-Agent` & rate limiting |
| **Amazon Bedrock (Nova Lite)** | **~$0.15–$0.30 / 1,000 checks** | Pay-per-token, capped at `650` output tokens; graceful fallback included |

---

## Quick Start (Local & Deploy)

```powershell
# 1. Install dependencies & build
npm install
npm run build

# 2. Run locally (falls back gracefully when Amplify env vars are absent)
npm start

# 3. Provision an authorized admin user in AWS Amplify Gen 3 Auth
#    (Password is prompted or piped via stdin — never pass in a CLI flag)
aws amplifygen3 backend user create --env production --email you@example.com --name "Admin Name" --email-verified

# 4. Deploy to AWS Amplify Gen 3 (applies SQL migrations & backend.auth automatically)
aws amplifygen3 deploy --env preview
# After verifying preview:
aws amplifygen3 deploy --env production
```

---

## Data Honesty & Safety Notice

- **Official Alerts:** 15 real Ghana FDA & WHO recalled/adulterated/falsified medicine records cite official regulatory portals (`sourceLabel`/`sourceUrl`). Remaining pilot examples are explicitly tagged `isIllustrativeExample: true`.
- **Community Directory:** Listing pharmacies on SafeMeds is **100% free (`GHS 0`)**. Current Accra entries are public directory listings—not formal paid endorsements.
- **Not a Medical Diagnosis:** SafeMeds provides pharmacovigilance signals and educational risk guidance, never laboratory chemical testing or diagnosis. Always consult a licensed pharmacist or doctor, and report unsafe products to **Ghana FDA (0800 151 000)**.

---

## License

Licensed under the **MIT License** (OSI-approved) — see [`LICENSE`](LICENSE) for full details.
