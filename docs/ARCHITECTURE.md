# Architecture — SafeMeds Africa

This document describes the **SafeMeds Africa** v2.0 architecture running on **AWS Amplify Gen 3** (`eu-north-1`) with **Managed PostgreSQL**.

## System Topology

```mermaid
flowchart LR
    U[Patient / Family / Pharmacy] --> AMP[AWS Amplify Gen 3 Hosting & WAF]
    AMP -->|"Static SPA (/*)"| SPA["Angular 19 Frontend<br/>dist/safemeds/browser"]
    AMP -->|"API Compute (/api/*)"| API["Node.js Server Adapter<br/>dist/safemeds/server/server.mjs"]
    API --> AGENT["Amazon Bedrock Safety Agent<br/>server/safemeds-agent.js"]
    AGENT --> ENG["Medicine & Consequence Engine<br/>server/safemeds-engine.js"]
    AGENT --> STORE["Moderated Store<br/>server/safemeds-store.js"]
    STORE -->|"Server-side @aws-amplifygen3/db-js"| PG[("AWS Amplify Gen 3<br/>Managed PostgreSQL")]
```

## PostgreSQL Schema (`migrations/`)

All schema changes live as ordered SQL files in `migrations/` and are applied automatically on `aws amplifygen3 deploy`:

1. `20261221231000_init_safelink_schema.sql` — Initial tables (`app_settings`, `indicators`, `reports`, `appeals`, `audit_log`) with Row-Level Security enabled.
2. `20261221234000_pivot_safemeds_and_businesses.sql` — Extends product types (`medicine`, `herbal`, `fda_reg`), adds medicine columns (`fda_reg_number`, `active_ingredients`, `manufacturer`, `batch_number`, `condition_risks`), adds `public.business_providers` (with RLS enabled), and seeds Ghana-first SafeMeds pilot records and verified licensed providers.

### Security Model (Postgres without Amplify Auth)
- Every table in `public` has `enable row level security` and **zero `anon` or `authenticated` Data API grants**.
- Only the server-side Node.js compute connects to PostgreSQL via `@aws-amplifygen3/db-js` (`amplify_admin` over the Amplify Postgres relay), enforcing input validation, IP rate limiting, and moderator passcode verification before any write.
- Primary multi-step investigation and optional photo label reading use the **Amazon Bedrock Safety Agent** (`server/safemeds-agent.js`) via passwordless Amplify Gen 3 integration (`aws amplifygen3 integration connect bedrock`, injecting `BEDROCK_REGION` / `BEDROCK_MODEL_ID` with zero static AWS keys). Falls back gracefully to deterministic Ghana FDA format & PostgreSQL community checks (or optional `GEMINI_API_KEY` OCR if configured) whenever Bedrock is unreachable.
