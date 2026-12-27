# Before My Dad Takes Another Pill: Building SafeMeds Africa with AWS Amplify Gen 3 and Amazon Bedrock

**Category:** `#social-good` (Health)  
**Live App:** https://preview-lcix--safelink-amplify.amplify.app  
**GitHub:** https://github.com/GodwinOkronipa/SafeLink-Amplify  
**Hackathon Livestream:** https://www.youtube.com/live/RudxRQam15s?si=E9kmWxC7eAX_b4nb

---

## Overview: What I Built

**SafeMeds Africa** is a calm, elder-friendly medicine safety platform designed for Ghanaian families and aging parents living with chronic conditions like hypertension, heart disease, diabetes, and kidney disease.

From a phone with zero login required, anyone can select who they are checking for (**Heart & BP**, **Diabetes**, **Kidney**, **Pregnancy**, or **General**), type a medicine name, herbal bottle, or Ghana FDA registration number—or snap a photo of the box—and receive:

1. **A live multi-step safety investigation** powered by an **Amazon Bedrock** tool-calling Safety Agent (`ConverseCommand` with Amazon Nova Lite), connected passwordlessly through AWS Amplify Gen 3.
2. **Community pharmacovigilance memory** stored in **AWS Amplify Gen 3 Managed PostgreSQL**, turning family and pharmacist reports into shared neighborhood alerts.
3. **Plain-language consequence guidance** in **English, Twi, and Ewe**, plus a 1-tap **WhatsApp Family Check Card** for caregivers.
4. **A direct bridge to verified Partners**—Pharmacy Council Ghana, HeFRA, and Ghana FDA-verified licensed pharmacies and tele-pharmacists—so families always have a safe, affordable next step.

SafeMeds stays **100% free for families**, supported by transparent monthly Partner listing plans (GHS 250 / 600 / 2,500) under a strict Editorial Independence Pledge: paying never buys safety approval or hides warnings.

---

## Why It Matters: My Dad's Medicine Counter

This project started at home. My dad lives with heart issues, and like so many older adults in Ghana, he regularly buys over-the-counter painkillers, loose strips, and herbal mixtures without always realizing how those products interact with his prescribed heart medication.

The national numbers are heartbreaking. According to the **UNODC**, nearly **500,000 deaths every year** in Sub-Saharan Africa are linked to substandard and falsified medical products, and roughly **34.6%** of unregistered/unlicensed products fail quality standards. In Ghana specifically, **WHO and World Heart Federation** data indicate **31%–35% of adults** live with hypertension, and cardiovascular disease accounts for roughly **19%–25%** of all deaths. Meanwhile, the Ghana FDA has repeatedly issued warnings and recalls on unlicensed herbal mixtures and street painkillers found to contain undeclared steroids and NSAIDs—ingredients that quietly spike blood pressure, cause fluid retention, and clash with daily drugs like amlodipine.

*(Note on pilot transparency: The Ghana FDA public warning contacts and referenced recall patterns reflect public advisories, while sample Partner listings and illustrative batch identifiers such as `FDA/SD.233-04192` are clearly labeled pilot records for demonstration.)*

---

## The "Aha" Moment (Actually, Two of Them)

My first **"aha" moment** came when I asked myself the hardest product question: *Why wouldn't someone just take a photo of a pill box and ask ChatGPT?*

The answer unlocked everything. **Generic AI chats have no community memory.** A standalone chatbot cannot remember that four families in Kumasi or Accra reported a loose, heat-degraded blister strip yesterday. It doesn't know Ghana FDA registration prefixes (`FDA/SD...` for orthodox drugs, `FDA/HD...` for herbal products), doesn't speak Twi or Ewe alongside Ghana FDA's official helpline (`0800 151 000`), and doesn't route an anxious caregiver directly to a license-verified pharmacist they can call right now.

My second **"aha" moment** was painfully visual. After deploying an early dark, full-screen scrollytelling design to Amplify, I opened it on a phone screen—and immediately hated it. The hero was cluttered, the bottom navigation bar wrapped awkwardly onto two rows, and my dad would never want to use it. That screenshot forced a complete redesign around **warm ivory, high-contrast emerald typography, large tap targets, a top-right slide-over menu drawer, 4 plain-language FAQs, and zero infrastructure jargon**. The collapsible investigation details keep the agent trace accessible to judges and pharmacists without overwhelming older readers.

---

## A Tip & Resource That Helped

The single biggest accelerator was installing the **`aws-amplify` skill from the Agent Toolkit for AWS** (`npx skills add aws/agent-toolkit-for-aws/skills`) directly inside this repository (`.agents/skills/aws-amplify/SKILL.md`).

Instead of guessing outdated Amplify Gen 2 snippets, the skill steered me straight to **Amplify Gen 3** (`amplify.jsonc` + `@aws-amplifygen3/adapter-nodejs`), managed **PostgreSQL** (`@aws-amplifygen3/db-js` with versioned SQL migrations and Row-Level Security enabled on every table), and **passwordless Amazon Bedrock integration** (`aws amplifygen3 integration connect bedrock`). Having `BEDROCK_REGION` injected via IAM-scoped roles—with zero static AWS access keys anywhere in the codebase—saved hours and kept security clean from day one.

One practical tip for anyone deploying a public Bedrock demo: **add per-IP rate limiting, a strict tool-step cap, and a graceful fallback before sharing your URL.** SafeMeds caps requests at `25 checks / 15 min` per IP, limits the Bedrock agent to `4` tool iterations and `650` output tokens with a 15-second timeout, and falls back smoothly to the deterministic Ghana FDA + PostgreSQL engine if Bedrock is unreachable.

---

## What It Costs to Run

I built SafeMeds so a community health tool can survive on a shoestring budget:

- **AWS Amplify Gen 3 Hosting & API Compute:** **$0/month** on the Amplify Free Tier (preview deployments, static Angular 19 assets, and server-side `/api/*` routes).
- **Amplify Managed PostgreSQL:** Included in the project's **Amplify Gen 3 Free Tier** allocation for pilot traffic.
- **Amazon Bedrock (`Amazon Nova Lite`, `eu.amazon.nova-lite-v1:0`):** Pay-per-token with no idle fee—roughly **$0.06 per 1M input tokens** and **$0.24 per 1M output tokens**, which works out to approximately **$0.15–$0.30 per 1,000 medicine checks** under our `maxTokens: 650` cap (and **$0 out-of-pocket** during the hackathon using AWS new-account sign-up credits).
- **Total expected pilot cost:** **Under $1/month** for thousands of family checks.

---

## What I Learned & What I Would Do Differently

1. **Design for the oldest user first.** Every time I traded flashy animation for larger typography, clearer spacing, and shorter sentences, the app immediately felt more trustworthy.
2. **Pair agentic reasoning with structured memory.** The Amazon Bedrock agent doesn't invent verdicts in a vacuum—it orchestrates four grounded tools: `lookup_community_alerts`, `inspect_label_heuristics`, `check_condition_interactions`, and `find_verified_partners`.
3. **What I'd do next with more time:**
   - Replace illustrative pilot records with a verified, continuously synced Ghana FDA product register feed (with official citation links on every recall).
   - Have native Twi and Ewe speakers—and a practicing Ghanaian community pharmacist—audit every translated guidance card and expand into voice playback.
   - Add client-side WebP compression before photo uploads so families on slower 3G connections get faster Bedrock vision checks.
   - Connect GitHub auto-deploys in Amplify Gen 3 and enable strict automated smoke tests on every pull request.

SafeMeds Africa was built for one simple promise: **before someone you love takes another pill, give them clarity, community memory, and a safe person to call.**
