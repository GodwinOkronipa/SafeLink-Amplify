# SafeMeds Africa — Hackathon Submission Checklist

**Selected Builder Center Category Tag:** `#social-good` *(Health focus)*  
**Live App URL:** https://preview-lcix--safelink-amplify.amplify.app  
**GitHub Repo:** https://github.com/GodwinOkronipa/SafeLink-Amplify  
**Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb

---

## Official Submission Requirements

- [x] **Amplify deployment (free tier):** Deployed on AWS Amplify Gen 3 (`safelink-amplify`, `eu-north-1`) with `amplify.jsonc` + `@aws-amplifygen3/adapter-nodejs` + Managed PostgreSQL (`@aws-amplifygen3/db-js`).
- [ ] **Re-deploy latest commit (`main`) with Bedrock connected:** Run `aws login --profile default`, connect Bedrock integration passwordlessly, and deploy to `preview`.
- [ ] **Live public URL verified:** Confirm HTTP `200` on `/`, `/api/health` (`storage.mode: "postgres"` and `agent.mode: "amazon-bedrock"`), and `POST /api/safemeds/check` returns `agentTrace`.
- [x] **GitHub repo + README:** Public repo with Angular 19 frontend, Node.js API, SQL migrations, Amazon Bedrock Safety Agent, Mermaid architecture diagram, cost breakdown, and local run instructions.
- [x] **Agent Toolkit skill installed & used:** `aws-amplify` skill installed at [`.agents/skills/aws-amplify/SKILL.md`](../.agents/skills/aws-amplify/SKILL.md).
  - *Proof screenshot command (run after `aws login --profile default`):*
    ```powershell
    aws agent-toolkit list-available-skills --region us-east-1 --profile default
    ```
    Take a screenshot showing the installed `aws-amplify` skill directory and/or the CLI output to include in your submission.
- [x] **Article (500+ words) drafted:** [`docs/SUBMISSION_ARTICLE.md`](SUBMISSION_ARTICLE.md) (~1,000 words covering overview, why it matters, two "aha" moments, Agent Toolkit tip, running costs, and lessons learned).
- [x] **Demo video script (< 3 min) drafted:** [`docs/DEMO_VIDEO_SCRIPT.md`](DEMO_VIDEO_SCRIPT.md) (~2:45 shot-by-shot script).
- [ ] **Demo video recorded & uploaded:** Record following `docs/DEMO_VIDEO_SCRIPT.md` and keep under **3:00**.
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
