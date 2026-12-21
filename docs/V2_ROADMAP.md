# SafeMeds Africa — Hackathon Submission Checklist & Roadmap

## Submission Links
- **Live Preview (AWS Amplify Gen 3 + Postgres):** https://preview-lcix--safelink-amplify.amplify.app
- **Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb
- **GitHub Repository:** https://github.com/GodwinOkronipa/SafeLink-Amplify

## Completed in v2.0
- [x] Full pivot to **SafeMeds Africa** targeting the **AWS Amplify Health Award**.
- [x] **Health-Condition Consequence Lens** (Heart & Blood Pressure, Diabetes, Kidney/Liver, Pregnancy, General) with English, **Twi**, and **Ewe** explanations.
- [x] **Medicine Label Photo Upload** + Ghana FDA registration format & community pharmacovigilance check stream.
- [x] **1-Tap WhatsApp Family Check Card** for caregivers.
- [x] **For Businesses Tab** — Verified Pharmacy & Tele-Pharmacist directory, transparent GHS pricing tiers, Editorial Independence Pledge, and live Postgres onboarding workflow.
- [x] **AWS Amplify Gen 3 Managed PostgreSQL** (`@aws-amplifygen3/db-js` + ordered SQL migrations with RLS).

## Next Milestones
- [ ] Connect `GodwinOkronipa/SafeLink-Amplify` to Amplify Gen 3 GitHub App for automatic CI/CD deploys.
- [ ] Optional: Add `GEMINI_API_KEY` or Amazon Bedrock integration via Amplify Gen 3 secrets for live vision OCR on uploaded medicine boxes.
- [ ] Deploy verified build to `production` (`aws amplifygen3 deploy -e production`).
