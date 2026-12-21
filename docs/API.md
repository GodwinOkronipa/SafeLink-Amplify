# API Reference — SafeMeds Africa

Base URL (Preview): `https://preview-lcix--safelink-amplify.amplify.app`  
Base URL (Local): `http://localhost:3000`

---

## Public Endpoints

- `GET /api/health` — Service health & PostgreSQL storage status (`{ status, service, storage }`).
- `GET /api/safelink/overview` — Product metrics (moderated indicators, verified warnings, verified providers, regional trends) and Ghana FDA channels.
- `GET /api/safelink/academy` — SafeMeds Health Academy lessons (English, Twi, Ewe) and scenario quizzes.
- `POST /api/safemeds/check-stream` *(alias: `/api/safelink/check-stream`)* — 4-stage NDJSON streaming medicine/herbal/FDA safety check.
  - Body: `{ "identifier": "Omama Herbal Mixture", "condition": "heart", "imageBase64"?: "...", "imageMimeType"?: "image/jpeg", "imageName"?: "box.jpg" }`
- `POST /api/safemeds/check` *(alias: `/api/safelink/check`)* — Synchronous JSON medicine check.
- `GET /api/safelink/indicators` — Filterable community pharmacovigilance feed (`type`, `status`, `category`, `q`).
- `POST /api/safelink/reports` — Submit a community medicine safety report (rate-limited, persisted to PostgreSQL).
- `POST /api/safelink/appeals` — Submit a manufacturer/pharmacy batch reassessment appeal (rate-limited, persisted to PostgreSQL).
- `GET /api/safemeds/providers` — List verified licensed pharmacies, tele-pharmacists, clinics, and transparent GHS listing plans (`type`, `region`, `q`).
- `POST /api/safemeds/providers` — Submit a licensed business listing application (rate-limited, persisted to PostgreSQL `public.business_providers` with `verification_status = 'pending'`).

## Protected Moderator Endpoints (`Authorization: Bearer <token>`)

- `GET /api/admin/auth-status`, `POST /api/admin/bootstrap`, `POST /api/admin/login`
- `GET /api/admin/queue` — Pending reports, business applications, appeals, indicators, and audit log.
- `POST /api/admin/reports/:id/moderate` — Verify, keep under review, or dismiss a medicine report.
- `POST /api/admin/providers/:id/moderate` — Approve (`verify`) or `suspend` a business listing after checking its Pharmacy Council / Ghana FDA license.
- `POST /api/admin/indicators/:id/status` — Update a medicine record's verification status.
- `POST /api/admin/appeals/:id/resolve` — Uphold & clear or decline an appeal.
