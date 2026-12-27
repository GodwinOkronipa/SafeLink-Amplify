# SafeMeds Africa — Brand Identity & Design System (`DESIGN.md`)

> **Brand Promise:** *Know before you take.*  
> **North Star:** Calm, dignified, elder-first medicine safety — pairing warm apothecary trust with modern clinical clarity.

---

## 1. Brand Strategy & Positioning

### Purpose
SafeMeds Africa protects families and aging parents in Ghana (and across Sub-Saharan Africa) from substandard, unregistered, and adulterated medicines—turning isolated household scares into shared community memory, plain-language chronic-care guidance, and direct access to license-verified pharmacists.

### Audience
- **Primary:** Older adults (55+) managing daily hypertension, heart disease, diabetes, or kidney medications on mobile phones.
- **Secondary:** Adult children and family caregivers checking pill boxes, herbal bottles, or WhatsApp-promoted remedies on a parent's behalf.
- **Ecosystem:** Licensed pharmacies, tele-pharmacists, clinics, and distributors (**Partners**) verified via Pharmacy Council Ghana, HeFRA, or Ghana FDA.

### Brand Personality
| Attribute | We Are | We Are Not |
|---|---|---|
| **Calm** | Reassuring, clear, unhurried | Alarmist, sensational, panicked |
| **Warm** | Family-centered, human, respectful of elders | Cold, sterile, robotic |
| **Trustworthy** | Evidence-led, transparent about limits & pilot records | Over-promising or pretending to lab-test a photo |
| **Accessible** | Large type, high contrast, plain English/Twi/Ewe | Technical, AWS/AI-jargon-heavy, cluttered |

### Voice & Tone Rules
- **Lead with the human action**, not the technology. Say *"Checked community & FDA alert database"*—never *"Executed SQL query against RDS."*
- **Never diagnose or scare.** Always pair a warning with a safe next step (talk to a pharmacist, call Ghana FDA `0800 151 000`).
- **Short sentences.** Aim for 8–16 words per instruction so older readers scan effortlessly on a 390px phone screen.
- **Consistent navigation vocabulary:** `Check Medicine`, `Updates` *(never "Radar")*, `Report`, `Partners` *(never "Businesses" or "Providers" in user-facing UI)*, `Learn`.

---

## 2. Logo System (Concept A — Geometric Split Capsule)

### Concept & Symbolism
The **SafeMeds Split Capsule** combines three unmistakable health symbols in one balanced silhouette:
1. **The vertical rounded capsule** — medicine verification and everyday care.
2. **The negative-space diagonal `S` curve** — *SafeMeds* and a continuous safety loop.
3. **The vibrant mint leaf / pulse core** — herbal & orthodox awareness, vitality, and heart-safe protection.

### Geometry & Clear Space
- **Canvas:** `100 × 100` integer `viewBox` with `180°` rotational symmetry around `(50, 50)`.
- **Capsule bounds:** `x="27" y="8" width="46" height="84" rx="23"`.
- **Minimum clear space:** Maintain at least **`0.25×` icon height** of uncluttered space on all sides.
- **Minimum render sizes:** `16px` (browser favicon), `32px` (header/UI badge), `180px` (Apple Touch), `192–512px` (PWA & app stores).

### Approved Logo Variations & Asset Inventory

| Asset | File | Background | Use Case |
|---|---|---|---|
| **Primary Mark (SVG)** | `public/logo.svg` | Transparent | Light surfaces, header, docs, web embeds |
| **Inverted Mark (SVG)** | `public/logo-inverted.svg` | Transparent | Dark mode header, deep emerald banners |
| **Monochrome Mark (SVG)** | `public/logo-mono.svg` | Transparent | Print, single-color stamps, watermarks |
| **App Icon Tile (SVG)** | `public/logo-app-icon.svg` | `#0D4A3E` (`rx="24"`) | Scalable rounded square app tile |
| **Favicon 16×16** | `public/icons/favicon-16x16.png` | Transparent | Browser tabs |
| **Favicon 32×32** | `public/icons/favicon-32x32.png` | Transparent | High-DPI browser tabs & bookmarks |
| **Apple Touch Icon** | `public/icons/apple-touch-icon.png` | `#0D4A3E` (`180×180`) | iOS Home Screen |
| **PWA Standard 192** | `public/icons/icon-192x192.png` | Transparent (`192×192`) | Android / Chrome install |
| **PWA Standard 512** | `public/icons/icon-512x512.png` | Transparent (`512×512`) | Splash screens & desktop install |
| **PWA Maskable 512** | `public/icons/icon-maskable-512x512.png` | `#0D4A3E` (`512×512`, 20% pad) | Android adaptive circular/squircle icons |
| **Dark Mark 192** | `public/icons/icon-inverted-192x192.png` | Transparent (`192×192`) | Dark-mode surfaces & slide decks |
| **Monochrome 192** | `public/icons/icon-mono-192x192.png` | Transparent (`192×192`) | Monochrome print & overlays |
| **Emerald App Icon 512** | `public/icons/app-icon-emerald-512x512.png` | `#0D4A3E` (`512×512`) | Builder Center / GitHub / social avatar |
| **Ivory Brand Avatar 512** | `public/icons/brand-avatar-ivory-512x512.png` | `#FAF8F4` (`512×512`) | Light social profiles & press kit |

### Logo Don'ts
- Do **not** stretch, rotate, or skew the capsule off its vertical axis.
- Do **not** add drop shadows, neon glows, outlines, or gradients onto the flat mark.
- Do **not** place `#0D4A3E` primary mark directly on dark backgrounds (use `logo-inverted.svg`).
- Do **not** replace the leaf/pulse core color with red or warning amber (keep red strictly for clinical danger verdicts).

---

## 3. Color System & Semantic Tokens

Our palette pairs **Warm Apothecary Ivory** with **Deep Emerald**—warm, reassuring, and engineered for **WCAG AA/AAA readability** in bright sunlight on mid-range mobile screens.

### Core Brand Palette
| Token | Hex | Role |
|---|---|---|
| `--emerald-deep` | `#0D4A3E` | Primary brand mark, primary buttons, headings accent |
| `--emerald-mid` | `#166554` | Hover states, active borders, secondary accents |
| `--emerald-bright` | `#1C856D` | Interactive focus highlights |
| **Leaf Core (Logo)** | `#22C58B` | Signature vibrant mint inside the primary capsule mark |
| `--mint-accent` | `#7AE0BC` | Dark-mode primary accent & leaf core on `#0D4A3E` |

### Light Theme (Default — Warm Ivory)
| Token | Hex | Usage |
|---|---|---|
| `--bg-page` | `#FAF8F4` | Global warm ivory canvas |
| `--bg-surface` | `#FFFFFF` | Cards, forms, modals, FAQ accordions |
| `--bg-muted` | `#EFF4F1` | Soft sage bands, pills, secondary surfaces |
| `--bg-inset` | `#F4F7F5` | Input wells, collapsible trace panels |
| `--text-primary` | `#13231F` | Headings & primary reading copy (high contrast) |
| `--text-secondary` | `#374B45` | Body paragraphs, descriptions |
| `--text-muted` | `#526761` | Captions, metadata, helper text |
| `--border-hairline` | `#DCE5E0` | Subtle card & row dividers |
| `--border-strong` | `#BCCBC3` | Input borders, outline buttons |

### Dark Theme (`[data-theme="dark"]`)
| Token | Hex | Usage |
|---|---|---|
| `--bg-page` | `#0A1714` | Deep botanical night canvas |
| `--bg-surface` | `#10241F` | Elevated dark card surface |
| `--bg-muted` | `#17312A` | Muted panels & active nav pills |
| `--bg-inset` | `#0D1D19` | Inputs & trace disclosure panels |
| `--text-primary` | `#F1F7F5` | Crisp off-white headings & text |
| `--text-secondary` | `#C2D6CF` | Body copy |
| `--text-muted` | `#93ADA5` | Captions & secondary labels |
| `--border-hairline` | `#214037` | Card dividers |
| `--border-strong` | `#325B4F` | Interactive borders |

### Clinical Verdict Tokens (Never Decorative)
| State | Light Foreground | Light Background | Light Border | Dark Foreground |
|---|---|---|---|---|
| **Safe / Verified Official** | `#0B5A44` | `#ECF8F3` | `#A3DAC5` | `#85E8C8` |
| **Caution / Under Review** | `#8A4E04` | `#FEF7E8` | `#ECD097` | `#F8CE82` |
| **Danger / Alert Verified** | `#A61E22` | `#FDF2F2` | `#EFB8BA` | `#FBAAB0` |
| **Info / Guidance** | `#0D4A3E` | `#EEF6F3` | `#B8D8CD` | `#CDEEE2` |

> **Accessibility rule:** Always pair verdict color with **an explicit text label AND a distinct geometric symbol** (`✓` official, `▲` caution, `!` alert, `○` no reports, `?` insufficient info) so color-blind readers never rely on hue alone.

---

## 4. Typography

- **Display / Editorial Serif:** `'Newsreader', Georgia, serif` — Warmth, authority, and dignity for hero headlines and key storytelling headings.
- **UI & Reading Sans:** `'Plus Jakarta Sans', -apple-system, sans-serif` — Clean geometric legibility across body copy, buttons, forms, and verdict cards.
- **Data & Codes Mono:** `'JetBrains Mono', ui-monospace, monospace` — Reserved for Ghana FDA codes (`FDA/SD.233-04192`), batch numbers (`#AM-409`), and phone numbers (`0800 151 000`).

### Elder-First Type Scale (`html { font-size: 17px }`)
- **Base body:** `1rem` (`17px`), `line-height: 1.55–1.65` (never smaller than `14px` for essential copy).
- **Hero H1:** `clamp(2.2rem, 4.6vw, 3.55rem)`, tight tracking (`-0.025em`), `line-height: 1.08`.
- **Section H2:** `clamp(1.6rem, 3vw, 2.25rem)`, `line-height: 1.18`.
- **Card titles:** `1.05–1.25rem`, weight `700`.
- **Form inputs & triggers:** Minimum `1rem` (`17px`) to prevent automatic iOS zoom and aid low-vision readers.

---

## 5. Layout, Spacing, Radii & Elevation

- **Max container width:** `1120px` with `1.25rem` (`20px`) horizontal page padding (`1rem` on mobile).
- **Navigation architecture:** Single-row sticky top header + **top-right slide-over sidebar drawer** on mobile/tablet *(no bottom tab bar, eliminating double-row clutter)*.
- **Touch targets:** Minimum **`44–48px` height** for all buttons, FAQ triggers, condition pills, and drawer rows (`62px` on FAQ triggers).
- **Corner radii:**
  - `--radius-sm`: `10px` (compact tags, inputs)
  - `--radius-md`: `14px` (trace boxes, nested panels)
  - `--radius-lg`: `20px` (cards, PWA prompt, modals)
  - `--radius-xl`: `24px` (hero frames, primary scanner card)
  - `--radius-pill`: `999px` (buttons, condition chips, status badges)
- **Elevation:** Soft tinted emerald ambient shadows (`rgba(13, 74, 62, 0.14–0.28)`), never harsh pure-black drop shadows in light mode.

---

## 6. Motion & Interaction Language

- **Curve:** `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`
- **Timing:** `140–160ms` micro-interactions (hover, toggle, accordion state), `260ms` surface entrances (PWA card, drawer).
- **Restraint:** Avoid jarring parallax curtains, flashing indicators, or scroll-jacking—calm predictability builds trust with older adults.
- **Feedback:** Every safety check streams real-time progress across 4 honest stages (`validate → reports → intelligence → assessment`).

---

## 7. Imagery Direction

Bespoke editorial photography lives in `src/assets/scenes/`:
- `scene-1-family.jpg` — Warm natural home light; Ghanaian family checking medicine together (Home Hero & OpenGraph card).
- `scene-2-heart.jpg` — Quiet dignity; older Ghanaian woman checking heart health at home (Story card 1).
- `scene-3-community.jpg` — Shared vigilance; neighbors sharing safety updates (Story card 2).
- `scene-4-pharmacy.jpg` — Approachable care; licensed Ghanaian pharmacist counseling across counter (Story card 3 & Partners Hero).

**Rules:** Natural lighting, authentic West African settings, dignified eye-level framing (`object-position: center 20–25%` so faces are never cropped), zero stock-photo clichés, zero overlaid text baked into images.

---

## 8. Component Principles

1. **Progressive disclosure:** Keep the primary verdict card calm and scannable (Verdict + Summary + Twi/Ewe Tabs + WhatsApp Family Card + Verified Partners). Place deeper technical details (`Investigation steps`, `Amazon Bedrock Safety Agent` badge, scoring signals) inside the collapsed **Safety details reviewed** accordion.
2. **Offline & install readiness:** Light **PWA install pop-up** (`beforeinstallprompt` + iOS Safari Share guidance) respects a 14-day dismissal cooldown, stays off-center from the main checker, and re-opens anytime from the top-right drawer.
3. **Editorial independence:** Verified Partner cards always display their regulatory license badge (`PCG-*`, `HeFRA-*`) and are visually distinct from FDA safety alert verdicts.
4. **Always-available escape hatch:** Ghana FDA Helpline (`0800 151 000`) is accessible from the top header, drawer, verdict footer, report page, and site footer.
