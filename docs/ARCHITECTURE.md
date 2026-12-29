# Architecture — SafeMeds Africa v2.0

This document describes the **SafeMeds Africa v2.0** architecture running on **AWS Amplify Gen 3** (`eu-north-1`) with **Managed PostgreSQL**, **Amplify Auth**, and **Amazon Bedrock**.

## System Topology

```mermaid
flowchart LR
    U["Patient / Family / Caregiver"] --> AMP["AWS Amplify Gen 3<br/>Hosting, CDN & WAF"]
    AMP -->|"Static SPA (/*)"| SPA["Angular 19 Frontend<br/>dist/safemeds/browser"]
    AMP -->|"API Compute (/api/*)"| API["Node.js Server Adapter<br/>dist/safemeds/server/server.mjs"]
    API --> AUTH["AWS Amplify Gen 3 Auth<br/>AMPLIFY_BACKEND_URL/auth/sign-in/email"]
    API --> OSM["OpenStreetMap Nominatim<br/>(Reverse Geocode + Haversine Fallback)"]
    API --> AGENT["Amazon Bedrock Safety Agent<br/>server/safemeds-agent.js"]
    AGENT --> ENG["Asymmetric Safety Engine<br/>server/safemeds-engine.js"]
    AGENT --> STORE["Moderated Store<br/>server/safemeds-store.js"]
    STORE -->|"Server-side @aws-amplifygen3/db-js"| PG[("AWS Amplify Gen 3<br/>Managed PostgreSQL")]
```

## Key Subsystems

### 1. Frontend (`src/app/`)
- **Angular 19 standalone components** with Signals and `OnPush` change detection.
- **Camera-first Home Scanner** (`check-medicine.component.ts`): Viewfinder hero above the text input, condition selector, OpenStreetMap GPS area detection, NDJSON stream progress UI, EN/Twi/Ewe consequence card, visual-context advice, real community reports panel, Safety-First note, and WhatsApp Family Check Card.
- **Partners Directory** (`for-businesses.component.ts`): Compact mobile row cards with real partner logos (or Concept A split-capsule SVG variation), location-only pills, GPS **Near me** filter, and dedicated `#partner=<id>` detail pages featuring storefront photos, official websites, and zero-key **Google Maps iframe embeds**.
- **6-Tab Admin Console** (`admin-moderation.component.ts`): Email & Password sign-in via AWS Amplify Auth with Overview & Logs, Reports, Pharmacies (Add/Edit media & websites), Alerts, Learn (Academy CRUD), and Appeals.
- **Assets & PWA**: 12 optimized real pharmacy logos/storefronts in `src/assets/partners/`, 4 WebP hero scenes in `src/assets/scenes/`, Concept A SVG logo suite + PNG icons in `public/`, `manifest.webmanifest`, `sw.js`, `robots.txt`, and `sitemap.xml`.

### 2. Agentic Safety Pipeline (`server/safemeds-agent.js` & `server/safemeds-engine.js`)
- Uses passwordless Amplify Gen 3 Bedrock integration (`BEDROCK_REGION` / `BEDROCK_MODEL_ID`, default `eu.amazon.nova-lite-v1:0`).
- Bounded 4-tool loop (`maxTokens: 650`, `15s` timeout):
  1. `lookup_community_alerts` — Queries `public.indicators` and returns up to 4 recent non-dismissed `public.reports` (`recentReports`).
  2. `inspect_label_heuristics` — Checks `FDA/SD` / `FDA/HD` format, NSAIDs, steroids, herbal risk, and miracle-cure claims.
  3. `check_condition_interactions` — Tailors guidance for Heart & BP, Diabetes, Kidney, Pregnancy, or General.
  4. `find_verified_partners` — Ranks nearby Accra pharmacies by requested/detected locality.
- **Asymmetric Safety Calibration (`evaluateConditionContraindication`):**
  - Eliminates false `0/100 Safe` verdicts for unknown products (`riskScore: 25`, `Unverified — Do Not Assume Safe`) and format-only checks (`riskScore: 12`, `FDA Format Recognized — Confirm Seal & Pharmacist`).
  - Elevates genuine FDA-registered NSAIDs/steroids to **High Risk** when contraindicated for Heart & BP, Kidney, or Pregnancy patients.
  - Falls back cleanly to deterministic rules when Bedrock is unavailable or unconfigured.

### 3. Location Services (`GET /api/safemeds/reverse-geocode`)
- Calls **OpenStreetMap Nominatim** with browser GPS coordinates (`lat`, `lon`), proper `User-Agent`, and `6s` timeout.
- Prefers direct neighborhood/suburb match against SafeMeds' 7 Accra localities (`Osu`, `East Legon`, `Cantonments`, `West Airport`, `Labone`, `Madina`, `Spintex`), falling back to Haversine GPS distance calculation.

## PostgreSQL Schema (`migrations/`)

All 6 migrations are ordered SQL files in `migrations/`, applied automatically on `aws amplifygen3 deploy`:

1. `20261221231000_init_safelink_schema.sql` — Base tables (`app_settings`, `indicators`, `reports`, `appeals`, `audit_log`) with RLS enabled.
2. `20261221234000_pivot_safemeds_and_businesses.sql` — Medicine/herbal/FDA fields + `public.business_providers` table (RLS enabled).
3. `20261228163000_real_ghana_fda_alerts_and_accra_pharmacies.sql` — 15 real Ghana FDA & WHO medicine alerts with official `source_label` / `source_url` citations + 15 real Accra pharmacies.
4. `20261228172500_remove_placeholder_korle_clinic.sql` — Removes the early fictional clinic placeholder.
5. `20261229111500_partner_media_websites_and_academy.sql` — Adds `logo_url`, `storefront_url`, `website_url`, and `locality` to `business_providers`; sets `monthly_fee_ghs = 0` (free community directory); creates and seeds `public.academy_lessons` (RLS enabled).
6. `20261229113000_admin_users_table.sql` — Creates RLS-enabled `public.admin_users` allow-list authorizing `godwinokronipa1@gmail.com` for Amplify Gen 3 Auth admin access (no passwords stored in SQL).

## Security Model
- **Row-Level Security:** Every table in `public` enables `row level security` with zero `anon` or `authenticated` Data API grants; only server-side Node.js compute accesses Postgres via `@aws-amplifygen3/db-js`.
- **Amplify Gen 3 Auth (`amplify.jsonc`):** `backend.auth` enables `emailAndPassword` (`minPasswordLength: 8`). Admin sign-in verifies credentials against `AMPLIFY_BACKEND_URL/auth/sign-in/email` using the `apikey` header (never `Authorization: Bearer`), checks `public.admin_users`, and issues an in-memory HMAC-SHA256 session token (`8h` expiry).
- **URL Sanitization & Rate Limiting:** Admin-submitted URLs allow only `https://`, `http://`, or `/assets/`. All public submission, check, geocode, and login endpoints enforce per-IP rate limiting.
- **No Static Cloud Keys:** Neither AWS credentials nor map API keys are committed to the repository.
