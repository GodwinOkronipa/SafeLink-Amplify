# SafeLink Africa — Know Before You Trust

> **Moderated community threat intelligence, link and phone safety checks, incident reporting, and rural digital safety education (Ghana-first).**

[![AWS Amplify Gen 3](https://img.shields.io/badge/Hosted_on-AWS_Amplify_Gen_3-FF9900?logo=amazonwebservices&logoColor=white)](https://preview-lcix--safelink-amplify.amplify.app)
[![Angular 19](https://img.shields.io/badge/Frontend-Angular_19-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)

- **Live Preview (AWS Amplify Gen 3 — `eu-north-1`):** https://preview-lcix--safelink-amplify.amplify.app
- **Amplify Deployment Monitor:** https://eu-north-1.console.aws.amazon.com/amplifygen3/apps/safelink-amplify/deployments/preview/s63lryclt8
- **Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb
- **GitHub Repository:** https://github.com/GodwinOkronipa/SafeLink-Amplify

---

## Overview

**SafeLink Africa** helps everyday users—starting with communities in Ghana and West Africa—verify suspicious links, domains, and phone numbers **before** clicking or sending money.

It pairs a fast, accessible **Angular 19** frontend with a lightweight **Node.js** HTTP API that defangs URLs without fetching them, matches moderated community reports, evaluates offline structural heuristics, and refers confirmed threats to official channels such as **Ghana's Cyber Security Authority (292)**.

> **Important disclaimer:** A community report is a warning signal, not proof of criminal activity. SafeLink Africa complements official reporting channels such as Ghana's Cyber Security Authority (292).

---

## Key Features

1. **Safety Checker (`Check Safety`)**
   - Check URLs, domains, and phone numbers with real-time stage-by-stage NDJSON streaming (`POST /api/safelink/check-stream`).
   - Defangs URLs safely without visiting or fetching potentially malicious pages.
   - Displays a clear assessment state (`no_reports`, `suspicious`, `verified_threat`, `insufficient_info`, `official`, `unable_to_check`), risk score, confidence status, and rule-by-rule signal breakdown.
2. **Incident Reporting & Appeals (`Report`)**
   - Submit anonymous or follow-up-enabled reports with category, channel, region, summary, and evidence type metadata.
   - Built-in abuse-prevention rate limiting (`429` with `Retry-After`) and duplicate report tracking.
   - Fair appeal/challenge flow (`POST /api/safelink/appeals`) so falsely flagged identifiers can be reviewed and cleared.
3. **Moderated Community Threat Intelligence (`Threat Intelligence`)**
   - Filterable public feed of verified warnings, items under review, and official indicators by type, status, category, and search query.
4. **Safety Academy (`Learn`)**
   - Practical digital safety lessons with checklists, quizzes, and localized **Ewe** and **Twi** guides.
5. **Moderator Dashboard (`Admin`)**
   - Passcode-authenticated moderation queue (`/api/admin/*`) for reviewing reports, updating indicator statuses, resolving appeals, and recording an audit log.

---

## Project Structure

```text
SafeLink-Amplify/
├── amplify.jsonc                         # AWS Amplify Gen 3 configuration
├── angular.json                          # Angular 19 CLI workspace config
├── package.json                          # Scripts and dependencies
├── proxy.conf.json                       # Dev-server proxy to Node API
├── scripts/
│   └── build.mjs                         # Builds Angular browser bundle + copies server/
├── server.ts                             # Full-stack Node.js server entrypoint
├── server/
│   ├── index.js                          # HTTP server, static hosting, rate limiter, REST/NDJSON API
│   ├── safelink-engine.js                # Normalization, defanging, heuristics, and risk scoring
│   ├── safelink-store.js                 # Moderated store, Ghana CSA channels, Safety Academy content
│   └── data/
│       └── safelink-store.json           # Seeded pilot threat indicators and store data
├── src/
│   ├── index.html                        # Root HTML shell
│   ├── styles.scss                       # Global styling and design tokens
│   └── app/
│       ├── app.component.{ts,html,scss}  # Navigation shell and tab routing
│       ├── models/safelink.model.ts      # Shared TypeScript interfaces
│       ├── services/safelink.service.ts  # Signal-based state and API client
│       └── components/
│           ├── check-threat/             # URL & phone checker with streaming progress
│           ├── report-incident/          # Incident reporting & appeal submission
│           ├── threat-intel/             # Filterable public threat intelligence feed
│           ├── safety-academy/           # Interactive lessons, quizzes, Ewe & Twi guides
│           ├── admin-moderation/         # Protected moderator queue & audit log
│           └── safelink-logo/            # Brand mark component
└── docs/
    ├── ARCHITECTURE.md                   # System architecture & Amplify Gen 3 topology
    ├── API.md                            # Complete REST & NDJSON streaming API reference
    └── V2_ROADMAP.md                     # v2.0 roadmap & hackathon submission checklist
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** (Node.js 24 LTS recommended for Amplify Gen 3)
- **npm**
- **AWS CLI v2** (only required for deploying to Amplify)

### Run Locally
```bash
npm install
npm run build
npm start
```
Then open `http://localhost:3000` (or the port specified via `PORT` / `--port`).

For separate frontend and backend dev servers with live reload:
```bash
# Terminal 1 — Node.js API server
npm run dev:server

# Terminal 2 — Angular dev server with API proxy
npm run dev:client
```

### Environment Variables
Copy `.env.example` to `.env` for local configuration:
```bash
GEMINI_API_KEY="MY_GEMINI_API_KEY"
SAFELINK_ADMIN_PASSCODE=""
```
Never commit `.env` or secret values. For AWS Amplify Gen 3, store secrets using:
```bash
aws amplifygen3 var set SAFELINK_ADMIN_PASSCODE "<your-passcode>" --secret
```

---

## Deploying to AWS Amplify Gen 3

This repository is configured with [`amplify.jsonc`](amplify.jsonc) using `@aws-amplifygen3/adapter-nodejs`:
- Static Angular frontend: `dist/fresnel/browser`
- Node.js API compute (`/api/*`): `dist/fresnel/server/server.mjs`
- Output directory: `.amplify`

```bash
# Verify AWS credentials
aws amplifygen3 app list

# Deploy to preview environment
aws amplifygen3 deploy

# Deploy to production environment (only after preview verification)
aws amplifygen3 deploy -e production
```

---

## Documentation

- [Architecture & Deployment Topology](docs/ARCHITECTURE.md)
- [API Reference (REST & NDJSON Streaming)](docs/API.md)
- [v2.0 Roadmap & Hackathon Submission Checklist](docs/V2_ROADMAP.md)

---

## Safety & Governance

- URLs are **never fetched** server-side during a safety check—analysis is strictly offline/normalized plus moderated community intelligence.
- All public submissions pass through **rate limiting** and enter a **moderation queue** before affecting public status labels.
- Challenged entries can be appealed via the **Appeal** workflow and audited through the moderator log.
