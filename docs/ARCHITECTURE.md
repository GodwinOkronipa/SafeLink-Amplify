# Architecture — SafeLink Africa

This document describes the system architecture for **SafeLink Africa** as deployed on **AWS Amplify Gen 3** (`eu-north-1`).

## High-Level Topology

```mermaid
flowchart LR
    U[User Browser / Mobile] --> AMP[AWS Amplify Gen 3 Hosting & WAF]
    AMP -->|"Static Assets (/*)"| SPA["Angular 19 SPA<br/>dist/fresnel/browser"]
    AMP -->|"API Requests (/api/*)"| API["Node.js Compute Adapter<br/>dist/fresnel/server/server.mjs"]
    API --> ENG["Threat Engine<br/>server/safelink-engine.js"]
    API --> STORE["Moderated Store<br/>server/safelink-store.js"]
    STORE --> DATA["JSON Seed & State<br/>server/data/safelink-store.json"]
```

## Frontend (`src/`)

- **Framework:** Angular 19 using Standalone Components, `ChangeDetectionStrategy.OnPush`, and Angular Signals (`SafeLinkService`).
- **Views:**
  - `CheckThreatComponent` — Accepts a URL, domain, or phone number and renders stage-by-stage NDJSON stream updates.
  - `ReportIncidentComponent` — Handles suspicious activity reports and appeals/challenges.
  - `ThreatIntelComponent` — Filterable directory of moderated indicators.
  - `SafetyAcademyComponent` — Interactive curriculum with checklists, quizzes, and localized Ewe and Twi guides.
  - `AdminModerationComponent` — Protected moderation workflow for reviewing reports, updating statuses, resolving appeals, and inspecting the audit log.

## Backend (`server/`)

- **Runtime:** Zero-framework Node.js `http` server (`server/index.js`) exported for compatibility with `server.ts` and `@aws-amplifygen3/adapter-nodejs`.
- **Safe Check Pipeline (`POST /api/safelink/check-stream`):**
  1. `validate` — Normalizes and defangs URLs or formats phone numbers without making outbound HTTP requests.
  2. `reports` — Checks the moderated community database for prior reports.
  3. `intelligence` — Runs offline structural heuristics (`inspectStructuralHeuristics`).
  4. `assessment` — Computes the final risk score, risk level, confidence status, recommended action, and Ghana CSA (292) referral info.
- **Abuse Prevention:**
  - In-memory IP-based rate limiting on `/api/safelink/reports` (15 req / 15 min), `/api/safelink/appeals` (10 req / 15 min), and `/api/admin/login` (12 req / 15 min).
  - Request body size limit (1 MB).
  - Path traversal protection and SVG hardening headers (`X-Content-Type-Options: nosniff`, sandboxed CSP).

## Build & Amplify Gen 3 Packaging

`scripts/build.mjs` runs during `npm run build` (invoked by `@aws-amplifygen3/adapter-nodejs`):

1. Temporarily omits `outputMode: "server"` from `angular.json` so `@angular-devkit/build-angular:application` builds `dist/fresnel/browser` cleanly without requiring `@angular/ssr`, then restores `angular.json` in `finally`.
2. Copies `server/`, `agent/`, `public/`, `server.ts`, `metadata.json`, and `.env.example` into `dist/fresnel/`.
3. Writes `dist/fresnel/server/server.mjs` calling `startFresnelServer(port, host)` with `resolvePortAndHost()`.

[`amplify.jsonc`](../amplify.jsonc) wires the build into Amplify Gen 3:

```jsonc
{
  "name": "safelink-amplify",
  "env": {
    "production": {},
    "preview": {}
  },
  "deploy": {
    "install": "npm install",
    "build": "npx @aws-amplifygen3/adapter-nodejs build --entrypoint dist/fresnel/server/server.mjs --route /api --static-dir dist/fresnel/browser",
    "output_directory": ".amplify"
  }
}
```

## Current Storage Limitation (Addressed in v2.0)

In v1.x, `server/safelink-store.js` persists data in `server/data/safelink-store.json` (local JSON file) and rate limits in memory. On serverless compute, filesystem writes are ephemeral across cold starts. Moving persistence, moderator auth, and audit logs to **AWS Amplify Gen 3 managed Postgres + Auth + Row-Level Security (RLS)** is the primary backend milestone in [V2_ROADMAP.md](V2_ROADMAP.md).
