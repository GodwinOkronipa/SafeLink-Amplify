# API Reference — SafeMeds Africa v2.0

Base URL (Production): `https://safemeds.amplify.app`  
Base URL (Local): `http://localhost:3000`

All JSON responses include `Cache-Control: no-store`. Rate-limited endpoints return `429` with a `Retry-After` header.

---

## Public Endpoints

### Health & Metadata
- `GET /api/health` — Service health, PostgreSQL storage status, and Amazon Bedrock Safety Agent status (`{ status, service, storage, agent }`).
- `GET /api/safemeds/overview` — Community metrics (verified warnings, family reports, listed pharmacies, regional trends) and Ghana FDA escalation channels.
- `GET /api/safemeds/academy` — Postgres-backed Health Academy curriculum (`lessons` with English, Twi, Ewe guides & scenario quizzes).

### Medicine Safety Checks (Agentic Flow)
- `POST /api/safemeds/check-stream` — **4-stage NDJSON streaming** medicine, herbal, FDA code, or photo safety check (`25 checks / 15 min` per IP).
  - Request body:
    ```json
    {
      "identifier": "Omama Herbal Mixture",
      "condition": "heart",
      "location": "Osu",
      "imageBase64": "...",
      "imageMimeType": "image/jpeg",
      "imageName": "bottle.jpg"
    }
    ```
  - Streams newline-delimited JSON stages: `validate` → `reports` → `intelligence` → `assessment`.
- `POST /api/safemeds/check` — Synchronous JSON medicine check returning:
  - `assessmentState`, `riskScore` (`0–100`), `riskLevel`, `statusLabel`, `recommendedAction`
  - `safetyPolicyNote` (Safety-First asymmetric calibration note)
  - `visualContext`, `drugClassAdvice` (from Bedrock Vision/Agent when active)
  - `communityReports` (recent moderated reports from other users matching the product)
  - `conditionGuidance` (English, Twi, Ewe)
  - `matchedLocation` & `recommendedProviders` (top 3 Accra pharmacies prioritized by locality)
  - `agentMode` (`"amazon-bedrock"` | `"deterministic-fallback"`) & `agentTrace`

### Location & Pharmacy Discovery
- `GET /api/safemeds/reverse-geocode?lat=<num>&lon=<num>` — Rate-limited (`20 / 15 min` per IP). Queries **OpenStreetMap Nominatim** with a Haversine nearest-locality fallback to map GPS coordinates to one of SafeMeds' 7 Accra database localities (`Osu`, `East Legon`, `Cantonments`, `West Airport`, `Labone`, `Madina`, `Spintex`).
  - Response: `{ ok: true, detectedArea, matchedLocality, distanceKm, source }`
- `GET /api/safemeds/providers?type=<all|pharmacy|pharmacist|clinic|distributor>&region=<all|...>&q=<text>` — Lists all verified/publicly listed Accra pharmacies (including `locality`, `logoUrl`, `storefrontUrl`, `websiteUrl`, `monthlyFeeGhs: 0`) and free community listing options.
- `POST /api/safemeds/providers` — Submit a free pharmacy listing application (`10 / 15 min` per IP; persisted with `verification_status = 'pending'`).
- `GET /api/safemeds/business-plans` — Returns the 3 free (`GHS 0`) community listing profiles.

### Community Pharmacovigilance & Appeals
- `GET /api/safemeds/indicators?type=<all|...>&status=<all|...>&category=<all|...>&q=<text>` — Filterable list of moderated alerts and Ghana FDA references.
- `POST /api/safemeds/reports` — Submit a community medicine safety report (`15 / 15 min` per IP; persisted to `public.reports` & `public.indicators`).
- `POST /api/safemeds/appeals` — Submit a manufacturer/pharmacy batch reassessment appeal (`10 / 15 min` per IP; persisted to `public.appeals`).

---

## Authentication & Protected Admin Endpoints

### Authentication Flow (AWS Amplify Gen 3 Auth)
- `GET /api/admin/auth-status` — Returns `{ authMode: "amplify-auth" | "passcode", envConfigured, bootstrapClaimed, requiresSetup }`.
- `POST /api/admin/login` — In production (`amplify-auth`), validates `{ email, password }` against `AMPLIFY_BACKEND_URL/auth/sign-in/email` (sending the publishable key in the `apikey` header), verifies `email` exists in `public.admin_users`, records an `admin_sign_in` audit entry, and returns `{ token, user: { email, name } }`. Falls back to legacy passcode login only when Amplify Auth env vars are absent.
- `POST /api/admin/bootstrap` — Legacy offline-only first-run passcode setup (disabled when Amplify Auth is active).

### Protected Admin CRUD (`Authorization: Bearer <token>`)
- `GET /api/admin/queue` — Full console snapshot: `reports`, `providers`, `indicators`, `academyLessons`, `appeals`, `auditLog` (latest 100), and `systemStatus` (`storage` + `agent`).
- `POST /api/admin/reports/:id/moderate` — Verify, keep under review, or dismiss a report.
- `POST /api/admin/providers` — Create a new pharmacy listing (sanitizes `logoUrl`, `storefrontUrl`, and `websiteUrl` to allow only `https://`, `http://`, or `/assets/`).
- `PUT /api/admin/providers/:id` — Update an existing pharmacy's details, locality, website, logo, storefront photo, or status.
- `POST /api/admin/providers/:id/moderate` — Approve (`verify`) or `suspend` a pharmacy listing.
- `POST /api/admin/indicators` — Create a new safety alert with official source metadata.
- `POST /api/admin/indicators/:id/status` — Update a medicine record's verification status (`verified`, `under_review`, `unverified`, `cleared`, `official`).
- `POST /api/admin/academy/lessons` — Create or update a Health Academy lesson (including Twi/Ewe guides and quiz).
- `DELETE /api/admin/academy/lessons/:id` — Delete a Health Academy lesson.
- `POST /api/admin/appeals/:id/resolve` — Uphold & clear or decline an appeal.
