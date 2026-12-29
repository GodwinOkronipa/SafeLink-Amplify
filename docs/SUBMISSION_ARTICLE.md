# Before My Dad Takes Another Pill: Building SafeMeds Africa with AWS Amplify Gen 3 and Amazon Bedrock

**Project Title:** SafeMeds: Agentic Medicine Verification and Community Health Portal for Sub-Saharan Africa  
**Builder:** Godwin Okronipa  
**Category:** `#social-good` (Health)  
**Live App:** https://safemeds.amplify.app  
**GitHub:** https://github.com/GodwinOkronipa/safemeds-africa  
**Explainer Video:** https://www.youtube.com/....  

---

## Overview: What I Built

**SafeMeds Africa** is a calm, elder-friendly medicine safety platform designed for Ghanaian and African families and aging parents living with chronic conditions like hypertension, heart disease, diabetes, and kidney disease.

From a phone with **zero login required**, anyone can pick who they are checking for (**Heart & BP**, **Diabetes**, **Kidney**, **Pregnancy**, or **General**), optionally tap **Use GPS** to match their neighborhood, and snap a photo of a medicine box, bottle, blister strip, or herbal label (or type a name / Ghana FDA number) to receive:

- **A Camera-First, 5-Step Agentic Safety Investigation** powered by an **Amazon Bedrock** tool-calling Safety Agent (`ConverseCommand` with Amazon Nova Lite), connected passwordlessly through **AWS Amplify Gen 3**.
- **Live Web & Ghana News Verification (`search_web_safety_news`)** so SafeMeds is never the only source of truth—cross-checking live Ghanaian news outlets (*GhanaWeb*, *CitiNewsroom*, *Modern Ghana*), FDA recall notices, and public medical drug references in real time.
- **Shared Community Pharmacovigilance Memory** stored in **AWS Amplify Gen 3 Managed PostgreSQL**, combining **15 real Ghana FDA & WHO recalled/adulterated medicine alerts** (with official citations) and real family/pharmacist reports surfaced directly on the verdict screen.
- **Asymmetric Safety Guidance in English, Twi, and Ewe**, English audio read-aloud, and a 1-tap **WhatsApp Family Check Card** for caregivers.
- **A 100% Free (`GHS 0`) Location-Aware Accra Pharmacy Directory** listing **15 real established pharmacies across Accra**—complete with real storefront photos, logos, official websites, interactive Google Maps embeds, directions, and **OpenStreetMap** GPS neighborhood matching so families always have a safe, trusted person to call nearby.

> **[INSERT SCREENSHOT 1: Mobile Home Scanner — Camera-First Viewfinder Hero, Condition Pills & OpenStreetMap "Use GPS" Area Selector]**

---

## Why It Matters: My Dad's Medicine Counter

This project started at home. My dad lives with heart issues, and like so many older adults in Ghana, he regularly buys over-the-counter painkillers, loose strips, and herbal mixtures without always realizing how those products interact with his prescribed heart medication.

The national numbers are heartbreaking. According to the **UNODC**, nearly **500,000 deaths every year** in Sub-Saharan Africa are linked to substandard and falsified medical products, and roughly **34.6%** of unregistered/unlicensed products fail quality standards. In Ghana specifically, **WHO and World Heart Federation** data indicate **31%–35% of adults** live with hypertension, and cardiovascular disease accounts for roughly **19%–25%** of all deaths. Meanwhile, the Ghana FDA has repeatedly issued warnings and recalls on unlicensed herbal mixtures and street painkillers found to contain undeclared steroids and NSAIDs—ingredients that quietly spike blood pressure, cause fluid retention, and clash with daily drugs like amlodipine.

---

## The "Aha" Moments (Three of Them)

My first **"aha"** moment came when I asked myself the hardest product question: *Why wouldn't someone just take a photo of a pill box and ask ChatGPT?*

The answer unlocked everything. Generic AI chats have no community memory and no local routing. A standalone chatbot cannot remember what families in Accra reported yesterday, doesn't speak Twi or Ewe alongside Ghana FDA's official helpline (`0800 151 000`), and cannot connect an anxious caregiver directly to a real pharmacy two streets away in Osu or East Legon.

My second **"aha"** moment was painfully visual. After deploying an early dark, full-screen scrollytelling design to Amplify, I opened it on a phone screen—and immediately hated it. The hero was cluttered, the bottom navigation bar wrapped onto two rows, and my dad would never want to use it. That screenshot forced a complete redesign around warm ivory, high-contrast emerald typography, large tap targets, a top-right slide-over menu drawer, a **camera-first viewfinder hero placed above the text box**, and plain everyday language with zero developer jargon.

My third **"aha"** moment was clinical: **asymmetric safety**. Early on, a clean Ghana FDA format or an unflagged product showed `0/100 Low Risk`. That wasn't good enough—in healthcare, a **false negative** (telling someone a harmful, fake, or contraindicated drug is "safe") can be fatal, whereas a **false positive** (asking them to pause and confirm with a pharmacist) is completely safe. So I rebuilt the engine around a **"Never Clear What You Cannot Prove"** policy:
- Unknown products now default to **`Unverified — Do Not Assume Safe` (`25/100`)**, never `0/100`.
- Even **genuine, FDA-registered drugs** like **Ibuprofen** or **Diclofenac** are automatically escalated to **High Risk (`Unsafe for Heart / BP`)** when the selected patient profile is Heart & BP, Kidney, or Pregnancy.

---

## Inside the 5-Step Agentic Flow & Pharmacy Bridge

Instead of a blank spinner or cryptic developer logs, SafeMeds streams 5 unhurried, human-readable steps with **5 bespoke animated micro-illustrations** (including a laser label scan, a pulsing community shield, a **spinning globe with a tapping cursor** while searching Ghana news, a live heart ECG waveform, and a bouncing pharmacy pin):

1. **Looking at your medicine** — Inspects the photo's full packaging context (sealed blister vs. loose pills, broken seals, expiry legibility) or parses the medicine name / Ghana FDA number.
2. **Checking community warnings** — Queries Amplify PostgreSQL (`lookup_community_alerts`) for Ghana FDA recalls and actual recent reports submitted by other families and pharmacists.
3. **Checking Ghana news & FDA alerts** — Runs `search_web_safety_news` across live Ghana-localized Google News RSS (*GhanaWeb*, *CitiNewsroom*, *Modern Ghana*, *Pulse Ghana*) and public medical drug references so SafeMeds is never the only source of truth.
4. **Checking what it means for your health** — Runs `inspect_label_heuristics` + `check_condition_interactions` + asymmetric contraindication checks, translating the verdict into **English, Twi, and Ewe**.
5. **Finding trusted pharmacies near you** — Runs `find_verified_partners` against PostgreSQL prioritized by the user's selected or **OpenStreetMap GPS-detected** Accra neighborhood (`Osu`, `East Legon`, `Cantonments`, `West Airport`, `Labone`, `Madina`, `Spintex`).

> **[INSERT SCREENSHOT 2: Mobile "Agent Running" Screen — 5 Plain-Language Steps with Custom Animated Icons]**

> **[INSERT SCREENSHOT 3: Mobile Verdict Screen — Traffic-Light Banner, EN/Twi/Ewe Consequence Card, What the Safety Agent Observed, Live Ghana News Sources & Nearby Pharmacies]**

### Free Community Pharmacy Connections (`GHS 0`)
I also realized that charging local pharmacies early on would slow down adoption when families need trusted options *today*. So SafeMeds Partners is now a **100% free (`GHS 0`) community directory** featuring **15 real established pharmacies across Accra** (honestly labeled as public directory entries until formally claimed). Each compact mobile card keeps clutter low—showing the pharmacy's real logo (or a SafeMeds split-capsule mark) and a clean **location-only pill**—and taps open into a dedicated shareable page (`#partner=<id>`) with a **real storefront photo**, **official website link**, **interactive Google Maps embed**, **Get Directions**, and **1-tap Call**.

> **[INSERT SCREENSHOT 4: Dedicated Pharmacy Detail Page — Storefront Photo, Official Website, Interactive Google Map & Call Button]**

---

## How the AWS Amplify Gen 3 Stack Amplified This Project

Rather than stitching together five separate cloud tools, **AWS Amplify Gen 3** let me build and ship the entire full-stack architecture from one repository and one CLI (`aws amplifygen3`):

- **Hosting, Edge CDN & Server Compute (`amplify.jsonc` + `@aws-amplifygen3/adapter-nodejs`):** Serves the Angular 19 PWA (`/*`) and Node.js REST + NDJSON streaming API (`/api/*`) together with built-in WAF and HTTPS.
- **Managed PostgreSQL with 6 Versioned SQL Migrations (`@aws-amplifygen3/db-js`):** Every schema change—indicators, community reports, appeals, 15 real Accra pharmacies with media/websites, Health Academy lessons, and `public.admin_users`—ships as an ordered SQL migration in `migrations/` with **Row-Level Security (RLS) enabled on every table**.
- **AWS Amplify Gen 3 Auth (`backend.auth`):** Powers real Email & Password authentication for the **6-tab Admin Console** (Overview & Searchable Logs, Reports, Pharmacies CRUD, Safety Alerts, Health Academy CRUD, and Appeals), verified against `AMPLIFY_BACKEND_URL/auth/sign-in/email` and authorized via `public.admin_users` with zero passwords stored in code or SQL.
- **Passwordless Amazon Bedrock Integration (`aws amplifygen3 integration connect bedrock`):** Injects `BEDROCK_REGION` and `BEDROCK_MODEL_ID` via IAM-scoped roles with **zero static AWS keys** in the codebase.
- **Preview & Production Environments:** Deploying to `preview` (`preview-br6q--safemeds.amplify.app`) let me test new migrations, OpenStreetMap geolocation, and live news search end-to-end before promoting to `https://safemeds.amplify.app`.

---

## A Tip & Resource That Helped

The single biggest accelerator was installing the **`aws-amplify` skill** from the **Agent Toolkit for AWS** (`npx skills add aws/agent-toolkit-for-aws/skills`) directly inside this repository (`.agents/skills/aws-amplify/SKILL.md`).

Instead of guessing outdated Amplify Gen 2 snippets, the skill guided me straight to Gen 3 (`amplify.jsonc`), RLS-first migrations, passwordless Bedrock integration, and `aws amplifygen3 backend user create` (piping credentials via `stdin` so secrets never touch flags or git).

One practical tip for anyone deploying a public agentic demo: **build generous timeouts, per-IP rate limits, and graceful fallbacks before sharing your URL.** SafeMeds rate-limits checks (`25 / 15 min`), caps the Bedrock agent at `5` tool steps and `800` output tokens (`25s` timeout), gives live news & OpenStreetMap lookups `12s` before falling back cleanly, and seamlessly keeps running via its deterministic clinical + live-news engine if Bedrock is unreachable.

---

## What It Costs to Run

I designed SafeMeds so a community health tool can run sustainably on a shoestring budget:

- **AWS Amplify Gen 3 Hosting, API Compute & Auth:** **$0/month** on the Amplify Free Tier.
- **Amplify Managed PostgreSQL:** **$0/month** within the Amplify Gen 3 Free Tier allocation.
- **OpenStreetMap Nominatim, Google Maps Embeds & Live News RSS:** **$0/month** (zero-key public endpoints with respectful rate limiting).
- **Amazon Bedrock (Amazon Nova Lite, `eu.amazon.nova-lite-v1:0`):** Pay-per-token with no idle fee—roughly **$0.15–$0.30 per 1,000 medicine checks** under our `maxTokens: 800` cap (and **$0 out-of-pocket** during the hackathon using AWS sign-up credits).

**Total expected pilot cost:** **Under $1/month** for thousands of family checks.

---

## What I Learned & What I Would Do Differently

- **Design for the oldest user first.** Every time I traded developer jargon for plain language, slowed an animation to breathe calmly, or made the camera the #1 button on screen, the app immediately felt more trustworthy.
- **Never treat one database—or one LLM—as the sole source of truth.** Pairing PostgreSQL community memory with **live Ghana web & news search** and **asymmetric clinical safety rules** turned SafeMeds from a simple lookup box into a genuine safety net.
- **What I'd do next with more time:**
  - Partner directly with the Pharmacy Council of Ghana and listed Accra pharmacies so stores can claim and update live stock/hours in real time.
  - Have native Twi and Ewe speakers—and a practicing Ghanaian community pharmacist—audit every translated guidance card and add natural Twi/Ewe voice playback.
  - Expand the free pharmacy directory beyond Greater Accra into Kumasi, Takoradi, Tamale, and Ho.

SafeMeds Africa was built for one simple promise: **before someone you love takes another pill, give them clarity, community memory, live safety evidence, and a trusted pharmacy nearby.**
