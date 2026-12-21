# SafeLink Africa v2.0 Roadmap & Hackathon Submission Checklist

## Hackathon Links

- **Live Preview (AWS Amplify Gen 3):** https://preview-lcix--safelink-amplify.amplify.app
- **Amplify Monitor:** https://eu-north-1.console.aws.amazon.com/amplifygen3/apps/safelink-amplify/deployments/preview/s63lryclt8
- **Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb
- **GitHub Repository:** https://github.com/GodwinOkronipa/SafeLink-Amplify

---

## v2.0 Priorities

### 1. Persistent AWS Amplify Gen 3 Backend
- [ ] Add managed PostgreSQL backend (`aws amplifygen3 local backend add`).
- [ ] Create versioned SQL migrations in `migrations/` for:
  - `public.indicators` (moderated threat indicators, confidence status, category breakdown)
  - `public.reports` (community reports with duplicate aggregation and moderation state)
  - `public.appeals` (appeals & resolution notes)
  - `public.audit_logs` (immutable moderation audit trail)
- [ ] Replace ephemeral in-memory admin passcode auth with **Amplify Gen 3 Auth** and moderator role checks + **Row-Level Security (RLS)** policies.

### 2. Automated CI/CD & Production Environment
- [ ] Connect `GodwinOkronipa/SafeLink-Amplify` to Amplify Gen 3 for automatic deploys on push (`main` → production, feature branches/PRs → preview).
- [ ] Configure runtime secrets (`SAFELINK_ADMIN_PASSCODE`, `GEMINI_API_KEY`) via `aws amplifygen3 var set <KEY> --secret`.
- [ ] Verify preview thoroughly, then deploy to `production` (`aws amplifygen3 deploy -e production`).

### 3. Product & Safety Enhancements
- [ ] Optional **server-side AI explanation layer** (Gemini / Bedrock) to summarize *why* a link/message looks suspicious in plain language, Ewe, and Twi.
- [ ] Expand structural heuristics for Ghana-specific Mobile Money (MoMo), telco, and banking impersonation patterns.
- [ ] Add persistent rate limiting and abuse protection (plus AWS WAF managed rules already enabled by Amplify Gen 3).
- [ ] Accessibility & low-bandwidth polish for rural mobile users (offline caching for Safety Academy lessons).

---

## Hackathon Submission Checklist

- [ ] Working live URL on AWS Amplify Gen 3 (HTTPS, returns `200`, tested end-to-end).
- [ ] Test all core flows on the live URL:
  - [ ] Safety check (`Check Safety`) streaming pipeline
  - [ ] Incident report submission (`Report`)
  - [ ] Appeal submission (`Report` → Appeal)
  - [ ] Threat Intelligence filtering (`Threat Intelligence`)
  - [ ] Safety Academy quiz & Ewe/Twi guides (`Learn`)
  - [ ] Moderator sign-in & queue review (`Admin`)
- [ ] Finalize README with screenshots/GIFs and demo video / livestream link (`https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb`).
- [ ] Verify no secrets or `.env` files are committed to Git.
- [ ] Verify repository license and hackathon submission form fields.
