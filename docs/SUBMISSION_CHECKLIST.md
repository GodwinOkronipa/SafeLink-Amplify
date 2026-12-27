# SafeMeds Africa — Hackathon Submission Checklist

**Selected Builder Center Category Tag:** `#social-good` *(Health focus)*  
**Live App URL:** https://preview-lcix--safelink-amplify.amplify.app  
**GitHub Repo:** https://github.com/GodwinOkronipa/SafeLink-Amplify  
**Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb

---

## Official Submission Requirements

- [x] **Amplify deployment (free tier):** Deployed on AWS Amplify Gen 3 (`safelink-amplify`, `eu-north-1`, Deployment `8s8lnhvai1`) with `amplify.jsonc` + `@aws-amplifygen3/adapter-nodejs` + Managed PostgreSQL (`@aws-amplifygen3/db-js`).
- [x] **Bedrock integration connected passwordlessly:** `safemeds_ai` (`eu.amazon.nova-lite-v1:0`) connected to `preview` with least-privilege IAM `SessionPolicy` (`BEDROCK_REGION=eu-north-1`, `BEDROCK_MODEL_ID=eu.amazon.nova-lite-v1:0`, zero static AWS keys).
- [ ] **AWS Bedrock account verification cleared:** Awaiting `aws-verification@amazon.com` on account `706353878561` (`FREE` plan, $120 credits). Once cleared, `POST /api/safemeds/check` flips automatically from `"deterministic-fallback"` to `"amazon-bedrock"` with zero code changes.
- [x] **Live public URL verified:** HTTP `200` on `/` and scene images; `/api/health` confirms `storage.mode: "postgres"` (`lastError: null`) and `agent.configured: true`; JSON & 4-stage NDJSON stream checks pass end-to-end.
- [x] **Public GitHub repo + OSI Open Source License + README:** `GodwinOkronipa/SafeLink-Amplify` verified **`PUBLIC`** with **[MIT License](../LICENSE)**, Angular 19 frontend, Node.js API, SQL migrations, Amazon Bedrock Safety Agent, Mermaid architecture diagram, cost breakdown, and local run instructions.
- [x] **Agent Toolkit skill installed & verified:** `aws-amplify` (`v3`, `aws-core`) confirmed via `aws agent-toolkit list-available-skills --region us-east-1` and installed locally at [`.agents/skills/aws-amplify/SKILL.md`](../.agents/skills/aws-amplify/SKILL.md).
  - *Take a screenshot* of `.agents/skills/aws-amplify/SKILL.md` and/or the CLI output above to attach as proof in your submission.
- [x] **Article (500+ words) drafted:** [`docs/SUBMISSION_ARTICLE.md`](SUBMISSION_ARTICLE.md) (~1,084 words covering overview, why it matters, two "aha" moments, Agent Toolkit tip, running costs, and lessons learned).
- [x] **Demo video script (< 3 min) drafted:** [`docs/DEMO_VIDEO_SCRIPT.md`](DEMO_VIDEO_SCRIPT.md) (~2:45 script with mandatory verbal mention of **"AWS Amplify your Ideas Competition"** + `#AWSAmplifyCompetition` description block).
- [ ] **Demo video recorded, uploaded PUBLIC & linked:** Upload to **YouTube, Vimeo, Facebook Video, or Youku** set to **Public**, start the description with **`#AWSAmplifyCompetition`**, include no copyrighted music/third-party trademarks, keep under **3:00**, and paste the link into your Builder Center submission form.
- [ ] **Original work confirmation:** Confirm SafeMeds Africa has not been published before.
- [ ] **Builder Center category tag set:** Tag submission with `#social-good`.

---

## Judging Criteria Mapping (25% Each)

| Criterion | How SafeMeds Africa Stands Out |
|---|---|
| **Technical innovation & originality** | Real multi-step **Amazon Bedrock** tool-calling Safety Agent (`lookup_community_alerts`, `inspect_label_heuristics`, `check_condition_interactions`, `find_verified_partners`) backed by **Amplify Gen 3 Managed PostgreSQL** community memory—not a stateless wrapper. |
| **Craft & execution** | Elder-friendly warm ivory editorial UI, top-right mobile slide-over drawer, 4 FAQs, English/Twi/Ewe consequence cards, per-IP rate limiting (`25 checks / 15 min`), zero static AWS keys, graceful fallback if Bedrock is unreachable, RLS on every SQL table. |
| **Usefulness & impact** | Grounded in real cardiac care for aging Ghanaian parents; addresses UNODC/WHO hypertension & substandard medicine risks; connects directly to Ghana FDA (`0800 151 000`) and Pharmacy Council-verified Partners. |
| **Creativity & storytelling** | Opens with the author's dad's heart meds, clearly answers "Why not just ask ChatGPT?", shows the honest mobile-screenshot redesign pivot, and shares transparent running costs (< $1/mo pilot). |

---

## Pre-Submission Accuracy Reminders (Review Before Publishing)

1. **Primary Ghana FDA links:** Verify exact primary recall advisory URLs on [fdaghana.gov.gh](https://fdaghana.gov.gh) for *Omama Herbal Mixture* and *Nkoyo / Nnompe Nnompe* before referencing them in the published Builder Center article.
2. **Twi & Ewe phrasing:** Have a native speaker review the short Twi and Ewe safety guidance strings for natural medical tone.
3. **Illustrative pilot records:** Keep sample Partner listings and `FDA/SD.233-04192` clearly labeled as illustrative pilot records (do not claim they are live commercial listings).
4. **Bedrock public-URL guardrails:** Remember `preview` is publicly reachable; keep rate limits (`25 / 15 min`), `MAX_TOOL_STEPS = 4`, and `MAX_OUTPUT_TOKENS = 650` active, and consider setting an AWS Budget alert in the console (e.g., $5/month).
