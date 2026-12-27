# SafeMeds Africa — Demo Video Script (< 3 Minutes)

**Target length:** **2:45** (strictly under 3:00)  
**Category:** `#social-good` (Health)  
**URL to show:** https://preview-lcix--safelink-amplify.amplify.app  
**Recording tips:** Use a warm, clear voice; record at 1080p; zoom browser to 100–110% so text is effortless to read; test **one** mobile viewport toggle (`390×844`) for 10 seconds to show elderly-friendly mobile polish.

---

## Shot-by-Shot Script

### 0:00 – 0:25 | Hook & Why It Matters (*Storytelling + Impact*)
- **On screen:** Open directly on the warm ivory **SafeMeds Africa** Home hero (`scene-1-family.jpg` + headline). Slowly scroll down once past the 3 editorial story cards (`scene-2-heart.jpg`, `scene-3-community.jpg`, `scene-4-pharmacy.jpg`).
- **Voiceover:**
  > "My dad lives with heart issues. Like millions of older adults in Ghana, he sometimes buys over-the-counter painkillers or herbal bottles without knowing if they clash with his blood pressure meds. Across Sub-Saharan Africa, nearly 500,000 deaths a year are linked to substandard and falsified medicines—and 1 in 3 Ghanaian adults live with high blood pressure. You could ask a generic AI chatbot about a box, but ChatGPT doesn't remember what your neighbors reported yesterday. So I built **SafeMeds Africa** on AWS Amplify Gen 3."

### 0:25 – 1:15 | Live Agentic Medicine Check (*Innovation + Execution*)
- **On screen:** Scroll back to the Home checker. Ensure **Heart & BP** lens is selected. Type **`Omama Herbal`** (or upload a clear medicine box photo if demonstrating Bedrock vision). Click **Check medicine**. Watch the 4-stage live NDJSON progress stream finish.
- **Voiceover:**
  > "Anyone can check a medicine with zero login. I pick **Heart & BP**—the lens for my dad—and search a product. Behind the scenes, our **Amazon Bedrock Safety Agent** powered by Amazon Nova Lite runs a bounded multi-step tool loop against **Amplify Managed PostgreSQL**: it checks community and Ghana FDA alert memory, inspects label and ingredient clues, evaluates heart-specific risks, and matches verified local pharmacists."
- **On screen:**
  1. Point to the clear verdict banner and plain-language summary.
  2. Click the **Twi** tab, then **Ewe** tab (briefly pause so judges see localized guidance), then switch back to **English** and tap **Listen** for 2 seconds.
  3. Click **Copy for WhatsApp** on the Family Check Card.
  4. Expand **Safety details reviewed** for 5 seconds so judges clearly see the **Amazon Bedrock Safety Agent** badge and the 4 `Investigation steps`.
- **Voiceover:**
  > "The main card stays calm and readable for elderly eyes—with English, Twi, and Ewe guidance, English read-aloud, and a one-tap WhatsApp Family Check Card to warn relatives. If you open **Safety details reviewed**, you can inspect the exact tools our Amazon Bedrock agent ran—kept tucked away so older readers never feel overwhelmed."

### 1:15 – 1:50 | Community Memory & Updates (*Impact + Completeness*)
- **On screen:** Open the **Updates** tab (show filterable alerts + honest pilot record labels), then click **Report** and briefly step through the report form fields and the **Ghana FDA (`0800 151 000`)** helpline modal.
- **Voiceover:**
  > "When a family spots a loose, heat-degraded strip or a bad batch, they report it straight into Amplify PostgreSQL—turning one warning into shared memory on our **Updates** feed. It also surfaces Ghana FDA's toll-free line (`0800 151 000`), WhatsApp, and SMS channels."

### 1:50 – 2:20 | Sustainable Business Model: Partners + Mobile Accessibility (*Craft + Originality*)
- **On screen:** Open the **Partners** tab—show the pharmacy hero (`scene-4-pharmacy.jpg`), category filters, **Call / Request Consult**, and the transparent GHS `250 / 600 / 2,500` plans + Editorial Independence note. Briefly switch DevTools to mobile (`390×844`), open the **top-right slide-over menu drawer**, and scroll to the **4 FAQ accordions** on Home.
- **Voiceover:**
  > "SafeMeds is 100% free for families. It's sustained by **Partners**—Pharmacy Council and HeFRA-verified pharmacies and tele-pharmacists who list verified refills and consultations, never buying safety approval. And on mobile, there's no cluttered bottom bar—just a clean top-right drawer, large tap targets, and clear FAQs."

### 2:20 – 2:45 | Architecture, Cost & Close (*Agent Toolkit + Wrap-up*)
- **On screen:** Quick 8-second cut to GitHub repo README showing the Mermaid architecture diagram and `.agents/skills/aws-amplify/SKILL.md` (proof of Agent Toolkit skill), then end on the live app URL `https://preview-lcix--safelink-amplify.amplify.app` and **`#social-good`**.
- **Voiceover:**
  > "I built SafeMeds using the AWS Amplify skill inside the **Agent Toolkit for AWS**, hosted on **Amplify Gen 3** with **Managed PostgreSQL** and passwordless **Amazon Bedrock** integration—costing roughly 15 to 30 cents per thousand checks, with per-IP rate limits and zero static AWS keys. Before someone you love takes another pill, SafeMeds gives them clarity, community memory, and a safe person to call."

---

## Quick Pre-Recording Checklist
- [ ] Run one test check on `https://preview-lcix--safelink-amplify.amplify.app` right before recording so Postgres & Bedrock are warm.
- [ ] Verify `/api/health` shows `"mode": "postgres"` and `"agent": { "mode": "amazon-bedrock" }`.
- [ ] Keep browser bookmarks bar & personal tabs hidden.
- [ ] Record at **≤ 2:55** total duration and upload public/unlisted link for submission.
