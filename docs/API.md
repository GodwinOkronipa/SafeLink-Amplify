# API Reference — SafeLink Africa

Base URL (Preview): `https://preview-lcix--safelink-amplify.amplify.app`  
Base URL (Local): `http://localhost:3000`

All JSON responses set `Cache-Control: no-store`.

---

## Public Endpoints

### `GET /api/health`
Health check endpoint.

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "service": "SafeLink Africa"
}
```

### `GET /api/safelink/overview`
Returns product overview, pilot metrics, regional threat trends, and Ghana CSA referral channels.

### `GET /api/safelink/academy`
Returns the Safety Academy curriculum (lessons, checklists, quizzes, Ewe & Twi guides) and Ghana CSA referral channels.

### `POST /api/safelink/check`
Synchronously checks a URL, domain, or phone number.

**Request Body:**
```json
{
  "identifier": "https://example.com"
}
```

**Responses:**
- `200 OK`: Full `RiskCheckResult` object.
- `400 Bad Request`: `{ "error": "..." }` when the identifier is invalid.

### `POST /api/safelink/check-stream`
Stage-by-stage **NDJSON** (`application/x-ndjson`) streaming check for progressive UI updates.

**Request Body:**
```json
{
  "identifier": "+233200000000"
}
```

**Streamed Events (newline-delimited JSON):**
1. `{ "stage": "validate", "status": "done" | "error", "detail"?: "...", "error"?: "..." }`
2. `{ "stage": "reports", "status": "done", "detail": "..." }`
3. `{ "stage": "intelligence", "status": "done", "detail": "..." }`
4. `{ "stage": "assessment", "status": "done", "result": { ...RiskCheckResult } }`

### `GET /api/safelink/indicators`
Lists moderated community threat indicators.

**Query Parameters:**
- `type`: `all` | `url` | `phone` (default: `all`)
- `status`: `all` | `verified` | `under_review` | `unverified` | `cleared` | `official` (default: `all`)
- `category`: `all` or category name (default: `all`)
- `q`: free-text search string

**Response (`200 OK`):**
```json
{
  "indicators": [ /* ThreatIndicator[] */ ]
}
```

### `POST /api/safelink/reports`
Submits a new suspicious activity report into the moderation queue.  
**Rate Limit:** 15 requests per 15 minutes per IP (`429` with `Retry-After`).

**Responses:**
- `201 Created`: Created report record and reference code.
- `400 Bad Request`: Validation error.
- `429 Too Many Requests`: Rate limit exceeded.

### `POST /api/safelink/appeals`
Submits an appeal/challenge against a flagged indicator.  
**Rate Limit:** 10 requests per 15 minutes per IP (`429` with `Retry-After`).

**Responses:**
- `201 Created`: Created appeal record and reference code.
- `400 Bad Request`: Validation error.
- `429 Too Many Requests`: Rate limit exceeded.

---

## Moderator / Admin Endpoints

All endpoints below except `auth-status`, `bootstrap`, and `login` require an `Authorization: Bearer <token>` header.

### `GET /api/admin/auth-status`
Returns whether `SAFELINK_ADMIN_PASSCODE` is configured via environment, whether bootstrap passcode setup has been claimed, and whether setup is required.

### `POST /api/admin/bootstrap`
One-time moderator passcode setup when not configured via environment variable.
- Body: `{ "passcode": "..." }`
- Response (`201 Created`): `{ "token": "..." }`

### `POST /api/admin/login`
Authenticates a moderator.  
**Rate Limit:** 12 attempts per 15 minutes per IP (`429` with `Retry-After`).
- Body: `{ "passcode": "..." }`
- Response (`200 OK`): `{ "token": "..." }`

### `GET /api/admin/queue` *(Protected)*
Returns `{ reports, indicators, appeals, auditLog }`.

### `POST /api/admin/reports/:id/moderate` *(Protected)*
Moderates a submitted report.
- Body: `{ "decision": "...", "note": "..." }`

### `POST /api/admin/indicators/:id/status` *(Protected)*
Updates a threat indicator's confidence/moderation status.
- Body: `{ "status": "...", "note": "..." }`

### `POST /api/admin/appeals/:id/resolve` *(Protected)*
Resolves a pending appeal.
- Body: `{ "outcome": "...", "note": "..." }`
