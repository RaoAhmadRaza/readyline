# Readyline: design handover

This file lets someone continue the Readyline design work in a new chat with no other context. It contains:

1. What the product is and how the work runs
2. The full design system (colours, fonts, spacing, corners, shadows, clouds, buttons, cards, fields, the LCD and the hardware switch)
3. The rules for copy and data
4. The sample data used across screens (keep it consistent)
5. Where the work stands (what's done, what's open)
6. The exact format for **reference image prompts**, plus one full example
7. The exact format for **build briefs** (animations, micro-interactions, components, assets), plus one full example
8. Mistakes to avoid

> **Colour correction that overrides everything else:** the mint is **#A6E9C5**, never #7CF2B0. Its hover is **#93DFB6**. Every build brief written before this handover used #7CF2B0 (hover #6EE8A4). When you hand any old brief to a coding agent, replace those values first (and "navy on mint 9.8:1" becomes "9.7:1"). The examples in this file already use the correct mint.

> **Checked against the code on 29 December 2026.** The landing page's neon green (#D6FF3D, "chartreuse") was replaced by the same soft mint, #A6E9C5, on 21 December. In the code the colour token is still named `chartreuse`, but its value is mint. If this file and `docs/product-spec.md` disagree, the spec wins.

---

## 1. The product and how the work runs

### 1.1 What Readyline is
- A practice-exam portal for **Salesforce certification exams** (the first two: **B2C Commerce Developer** and **Agentforce Sales Consultant**). "Readyline" is the working brand name.
- **The idea:** *"Ready isn't a feeling."* The site tells learners, with numbers, whether they are ready for the exam: a "ready line" above the pass mark, ranking weak areas by **points at risk** (exam marks lost), not by percentage.
- **The signature object:** a physical **hardware switch** with two positions, **NOT YET** and **READY** (§2.10). It appears on the landing hero and as a small motif elsewhere.
- **Independent:** every page says "Independent. Not affiliated with Salesforce." No Salesforce logos, ever.
- **The feel:** "looks and feels like a SaaS but isn't a SaaS". Premium, modern, tactile, a little Gen Z without alienating older learners. Light, calm, flat UI with one tactile 3D object. The landing page is expressive (GSAP motion); the app pages are quiet and fast.

### 1.2 The working loop (repeat for every screen)
The user pastes one screen from their product spec (a markdown section such as "# 13. Contact") and asks for reference image prompts. Then:

1. **Reference image prompts.** Reply in chat: a short intro saying how many images and what each shows, the decisions you made (bold lead-ins), then each prompt in its own code block, then short notes (placeholders, what the build brief will cover). Format in §6.
   - The user's request wording is usually: *"give me the prompt for the reference image of this page excluding the header and footer super detailed prompt following the direction we already do"*.
2. **The user generates the images** (an image model such as Nano Banana Pro) and sends them back with: *"give all the animations and all the micro interactions and components to build and assets to generate for this section in detail in a prompt that i will give to the coding agent… when the coding agent is done with the build it will give me the prompts for the assets it wants"*.
3. **Build brief.** Check the images against the spec and the design system, then write a markdown file `Readyline_<Screen>_Build_Prompt.md` and send it as a file. In chat, give a short summary: the fixes to the images, the main points, and the decisions the user must confirm. Format in §7.

Rules for the loop:
- **The spec is the source of truth.** The images are visual reference. Where they disagree, the spec wins, and you say so.
- **3D objects are never built in 3D.** They are generated as images (on flat #808080 grey for background removal) and layered in the page. The coding agent ends every build with an **Asset Request** listing the images it needs and a ready-to-paste prompt for each.
- **Don't ask the user to choose styles.** Decide, state the decision, and move on. Ask only when something truly blocks the work.
- **Check the user's images carefully** for drift: wrong numbers, typos, wrong colours, invented text, misaligned elements, wrong fonts. Every fix goes in the brief's "Fixes to the reference images" table.
- **Run the contrast script** (§2.12) for any new colour pair before using it.

### 1.3 Tech stack assumed by the briefs
- Next.js (App Router), TypeScript, Tailwind CSS.
- **Landing page:** GSAP 3 with @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Draggable, Inertia, MotionPath, TextPlugin, Observer, plus Lenis smooth scrolling.
- **App pages:** CSS-only motion (≤ 200 ms). Base UI components (Dialog, etc.). Shiki for build-time code highlighting. The cart has its own small store (`src/components/cart/cartStore.ts`); there is no Zustand.
- Hosting Vercel, database and sign-in Supabase (the spec names these), payment provider not chosen (Stripe or Paddle), email provider not chosen. Email magic-link sign-in behind an `AuthProvider` interface.

---

## 2. The design system

### 2.1 Two zones
| Zone | Where | Mood | Primary button | Motion |
|---|---|---|---|---|
| **Landing** | `/` (11 sections) | Expressive, bolder colour, the switch, stickers, one scribble per section | **Mint #A6E9C5** with navy text | GSAP + Lenis, award-site level |
| **App** | Every other page: exam pages, check, result, plan, guides, pricing, trust pages, contact, legal, dialogs, error states | Calm, flat, fast | **Mint #A6E9C5** with navy text | CSS only, ≤ 200 ms; reading pages almost none |

**Never the old neon green (#D6FF3D), on any page.** Mint is the one accent across the whole site.

### 2.2 Colours
| Token | Hex | Use |
|---|---|---|
| `navy` | **#032D60** | Main text, headings, icons, selected states, focus rings, dark bars (offline bar) |
| `sky` | **#0B5FD9** | Links (always underlined); landing blue fields. White text on sky passes (5.75:1) |
| `cloud` | **#F3F8FF** | Page background, top bands of reading pages |
| `white` | #FFFFFF | Cards, dialogs, inputs, reading areas |
| `paleBlue` | **#E3EFFF** | Soft boxes, summary boxes, table header rows, selected radio rows, info notices, icon squares, inline code, count strips |
| `cyan` | **#8ED0FF** | Clouds only (at about 30% opacity on app pages) |
| `slate` | **#4A5B78** | Secondary text, captions, hints, mono labels, counts |
| `border` | **#C9D3E0** | Card and row borders, hairlines (decorative edges only) |
| `inputLine` | **#7D8DA6** | Input, select, textarea borders; radio rings (3.4:1, needed so fields are visible) |
| `mint` | **#A6E9C5** | App primary buttons, ✓ circles, "Published" step, "Rescored: yes" chip, "Back online" bar, sent-state check circle. **Text on mint is always navy** (9.7:1). Mint is a fill, never text |
| `mintHover` | **#93DFB6** | Mint button hover (navy on it 8.7:1) |
| `tangerine` | **#FF6A3D** | Landing accents and the switch's NOT YET lamp; on app pages only tiny dots (e.g. "in review"). **Never as text; never text on blue** |
| `errorLine` | **#E5532A** | Darkened tangerine for error borders, error left edges and alert icons (3.75:1). **Error text stays navy** |
| ~~`chartreuse`~~ | ~~#D6FF3D~~ | Retired. Use mint #A6E9C5 everywhere |
| `editorNavy` | **#021F45** | Code-editor backgrounds on the landing page |
| `lcdBg` | **#B9C4A6** | LCD screen (switch, status pages) |
| `lcdRim` | **#A7B392** | LCD rim |
| `lcdInk` | **#1F2A14** | LCD digits (8.2:1 on lcdBg) |
| `hoverTint` | **#F7FAFF** | Row hover fill on app lists |
| `topbarLine` | **#D9E1EC** | App top-bar bottom line |

Verified contrast (WCAG): navy on white 13.6:1 · navy on cloud 12.7:1 · navy on paleBlue 11.7:1 · navy on mint 9.7:1 · navy on mintHover 8.7:1 · slate on white 6.9:1 · slate on cloud 6.4:1 · slate on mint 4.9:1 · sky on white 5.75:1 · white on navy 13.6:1 · lcdInk on lcdBg 8.2:1 · inputLine on white 3.4:1 · errorLine on white 3.75:1. Failing pairs (never use for meaning): border on white 1.5:1, tangerine on white 2.85:1, mint on white 1.4:1 (fine for a button fill because the navy label carries it).

### 2.3 Fonts
| Font | Use | Notes |
|---|---|---|
| **Cabinet Grotesk Extrabold** | Display: H1, H2, card titles on landing, dialog titles, "Sent.", "Thanks." | Tight, heavy, slightly quirky |
| **General Sans** | Body, labels, buttons, inputs, options, table cells | Body 16–18 px; reading pages 18 px / 1.65 line height |
| **JetBrains Mono** | Eyebrows ("CONTACT", "METHOD"), dates, reference codes (#B2C-0142), counts ("98 / 2000"), table headers, sheet captions, code | Eyebrows 12–14 px letter-spaced, slate |
| **DSEG7 Classic** | LCD digits only (switch, status pages) | Seven-segment; can't draw a capital R ("Err" is the classic error display). Ghost "888" behind at 10% |

Never use monospace for non-code answers. Code shows in JetBrains Mono with Shiki highlighting.

Type scale used on app pages:
| Role | Size |
|---|---|
| Page H1 (centred pages) | Cabinet Grotesk 56 px desktop / 36 px phone |
| Reading-page H1 | 44 px / 32 px |
| Status-page H1 (404, error) | 48 px / 32 px |
| H2 (reading pages) | 28–30 px |
| Dialog title | 26 px (22 px phone) |
| Summary line under H1 | General Sans 19 px slate |
| Body | 16–18 px |
| Labels | 15–16 px semibold navy |
| Hints, captions | 13–14 px slate |
| Eyebrows, dates | JetBrains Mono 13–14 px slate |

### 2.4 Spacing and layout
- 4 / 8 px base grid.
- **Containers:** content column 1120 px centred; top-band text container 1000 px on reading pages (align it to the body container); reading column ≈ 680 px (max 68 characters); sticky "ON THIS PAGE" contents column 260 px; forms max 640 px; dialogs 560 px; status-page column max 560 px.
- **Gaps:** form fields 24 px apart; card grids 24 px; reading-page sections 56 px apart with a hairline; cards 16 px apart in lists.
- **Padding:** small cards 24 px; form cards 36 px (20 px phone); dialogs 32 px; summary boxes 28 px.
- **Phone:** 20 px side padding; touch targets ≥ 44 px; 390 × 844 pt layout for phone images.
- **Desktop image frame:** 1440 px width.

### 2.5 Corners
| Element | Radius |
|---|---|
| Big cards, form cards, dialogs, bottom-sheet top corners | **28 px** |
| Medium cards (quick-answer cards, table cards, correction rows, summary boxes) | 20 px |
| Rows (radio rows, list rows) | 12–16 px |
| Inputs, selects, textareas, inline strips | 12 px |
| LCD tile | 14 px |
| Buttons, pills, chips | fully rounded |

### 2.6 Shadows
- **Card (soft):** `0 1px 2px rgb(3 45 96 / .06), 0 8px 24px rgb(3 45 96 / .08)`.
- **Card hover:** a little deeper, plus `translateY(-2px)`.
- **Dialog:** `0 24px 64px rgb(3 45 96 / .18)`.
- **LCD:** inner shadow on the top edge `inset 0 2px 4px rgb(31 42 20 / .18)`.
- No glow, no coloured shadows, no gloss.

### 2.7 Clouds
- **Flat, simple cloud shapes**, cyan #8ED0FF. On app pages at about 30% opacity.
- Used in the **top band** of reading pages (three faint clouds) and on status pages (`<Sky tone="quiet" />`: four clouds around the edges, never behind text).
- The cloud hints at Salesforce **without being its logo**. Never the Salesforce cloud logo, never a cloud with text in it, never clouds below the top band on reading pages.
- Built as a `Sky` component (SVG shapes), not images.

### 2.8 Buttons and links
| Kind | Look |
|---|---|
| **Primary (app)** | Mint #A6E9C5 pill, navy General Sans semibold 16–17 px, 56 px tall (48 px in dialogs, 52 px on phone), 32 px side padding. Hover #93DFB6 (120 ms). Press `scale(.98)` (100 ms) |
| **Secondary** | White pill with a 1.5 px navy outline, navy text |
| **Text button** | Navy semibold, no border (e.g. "Cancel") |
| **Link** | Sky #0B5FD9, always underlined; hover underline 1 → 2 px; arrows "→" after link text |
| **Disabled** | 40% opacity look, but `aria-disabled="true"` (still focusable; pressing explains why). Never the `disabled` attribute on primary actions |
| **Focus ring** | 2 px navy, 2 px offset, on everything focusable |
| **Landing primary** | Mint #A6E9C5 pill with navy text |

### 2.9 Cards, fields and other components
- **Cards:** white, 1 px #C9D3E0 border, soft shadow, 20–28 px radius. Whole-card links use the **stretched-link pattern** (one real link, the card clickable, inner links still work).
- **Icon squares:** 40 px paleBlue rounded squares with a navy line icon (one line-icon set site-wide).
- **Inputs:** 52 px tall, 12 px radius, 1.5 px #7D8DA6 border, white; focus 2 px navy border; labels above (15 px semibold navy); "(optional)" in regular weight inside the label; hints under (13 px slate).
- **Errors:** 2 px #E5532A border; under the field a 16 px circled "!" icon in #E5532A + navy 14 px message; `aria-invalid`. Never colour alone, never shake.
- **Notices:** white or paleBlue row, 12 px radius; errors get a 4 px #E5532A left edge; info notices paleBlue with a slate or navy icon.
- **Character counts:** JetBrains Mono 13 px slate "{n} / {max}", no thousands separators, counted in code points with one shared helper (client and server).
- **Radio rows:** 48 px (52 px phone), 12 px radius, 1 px border; selected = paleBlue fill, 2 px navy border, filled navy dot.
- **Tables:** real tables in white cards, paleBlue header row in JetBrains Mono 12 px slate caps, 16 px cells, hairlines; on phone they become stacked cards (or scroll horizontally for numeric tables).
- **Summary box "IN PLAIN WORDS":** paleBlue, 20 px radius, 28 px padding, mono label, rows with 24 px mint ✓ circles (navy check) and navy 18 px semibold text.
- **"To confirm" chip:** an inline pill with a 2 px dashed slate border at 50%, white fill, slate 14 px text naming the missing value. Shown in development; production builds fail while any remain.
- **Placeholder card:** dashed border card with a navy ⓘ and "Coming before launch" (for content not decided yet, e.g. authors).
- **Step list:** chips joined by a 2 px navy line (e.g. Draft → Expert check → Second check → Published (mint) → Recheck due → Retired).
- **Stickers and scribbles (landing only):** stickers slightly rotated; at most one hand-drawn scribble per section.
- **Reading-page template (`TrustPageLayout`):** cloud top band (eyebrow, H1, summary, "Last updated {date}"), white body with a sticky 260 px "ON THIS PAGE" list (navy links, current item bold with a filled dot) and a 680 px reading column; bottom line on every page: "Something wrong on this page? Email {support email}." + "Independent. Not affiliated with Salesforce."
- **Support email placeholder:** `support@readyline.example` (the ".example" ending marks it as a sample; builds warn until it's replaced).

### 2.10 The hardware switch (signature object)
- A **matte white** device body with a **knurled aluminium lever**, engraved labels **NOT YET** and **READY**, a **tangerine NOT YET lamp**, a **green READY lamp**, and a small **grey-green LCD** (lcdBg #B9C4A6, ink #1F2A14, DSEG7 digits, e.g. "47/60").
- Built as **layered images**: `switch-base` (lever removed, lamps off, LCD blank), `switch-lever` (separate), lamps as CSS overlays, the LCD as DOM text. Positions in `switch.config.ts` with a `?debug=switch` alignment overlay. Plan B: a frame set `switch-frame-0…4`.
- All 3D assets are generated on **flat #808080 grey** for background removal (e.g. rembg).
- Behaviour on the landing hero: the learner can drag the lever, but it **refuses** to go to READY and springs back with "Not yet. Setup is under 60%."; the final section shows it reaching READY.

### 2.11 Motion
| Context | Rules |
|---|---|
| Landing | GSAP timelines, ScrollTrigger pinning, SplitText reveals, Flip, Draggable; Lenis smooth scroll; everything respects reduced motion |
| App pages | CSS only, ≤ 200 ms, no shake, no bounce: hover 120–150 ms, press scale .97–.98 at 100 ms, cross-fades 150 ms, height eases 200 ms |
| Reading pages (guides, trust, legal) | Almost none: the only animation is a 2 s paleBlue highlight on anchor arrival |
| Reduced motion | Every animation becomes instant |

### 2.12 Contrast checker (run it for every new colour pair)
```python
import sys
def lum(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def ratio(a,b):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
# usage: python contrast.py navy:#032D60:mint:#A6E9C5 ...
for arg in sys.argv[1:]:
    n1,c1,n2,c2=arg.split(':'); r=ratio(c1,c2)
    print(f"{n1} on {n2}: {r:.2f}  {'PASS text' if r>=4.5 else 'PASS large/UI' if r>=3 else 'FAIL'}")
```
Text needs ≥ 4.5:1; large text, borders that identify controls, and icons that carry meaning need ≥ 3:1.

---

## 3. Copy and content rules
- **Plain words, sentence case**, short sentences. Headlines are short and declarative ("Ask us anything.", "Corrections.", "This page isn't here.").
- **Honest claims only:**
  - never "you will pass", pass guarantees or percentiles;
  - no learner counts, pass rates, "trusted by", testimonials or star ratings unless real and shown with their sample size;
  - no email gates, no was-prices, no countdowns, no dark patterns, no pre-ticked boxes;
  - no "by visiting this site you agree" banners; no chatbot pretending to be a person.
- **Never invent** names, credentials, company details, addresses, laws, release dates, retention periods or former exam names. Use a "To confirm" chip, a placeholder card, or a config value that's `null` until decided.
- **Answers are never in the HTML** before the learner checks; server endpoints check answers.
- **Every number comes from config or data**, never typed into copy ("if a page says it, it must be true today"). Build checks and tests enforce it.
- **Every page and entry is dated** on trust pages.
- **Salesforce:** official exam names only ("Salesforce Certified B2C Commerce Developer"), no logos, "Independent. Not affiliated with Salesforce." on every page; no copied Salesforce doc text beyond short quotes with a link; never use exam dumps.
- **Exact copy in prompts:** every visible string in quotes, "spelled exactly", and "Only the quoted text" in the negatives.
- **Count sample text exactly** (character counts like "98 / 2000" must match the sample).

## 4. Sample data used across screens (keep it consistent)
These are the fixture values the designs use. Real exam facts (pass marks, question counts, weights) must come from the official exam guides in the exam data files; only the two section weights below were checked online.

- **Exams:** B2C Commerce Developer: 60 questions, pass 39/60 (65%), **ready line 45/60** (75%). Agentforce Sales Consultant: pass 44/60 (73%), **ready line 50/60** (83%). The ready line is the pass mark plus **10 percentage points**; copy on /updates says "the ready line is the pass mark plus 10 points", which means percentage points (always show the "of 60" numbers beside it so nobody reads it as +10 questions).
- **Ready rules:** ready line on two unseen mocks, 60% per section across two mocks, the latest mock under 14 days old.
- **Pools per exam:** 180 mock + 20 check + 200 practice = 400 questions.
- **Section results (sample):** Application development 81%, Data management 75%, Setup 57% (8 of 14; never 58%), Working with a B2C site 86%.
- **Official weights (verified):** Setup 11%, Work with a B2C site 12%.
- **Points at risk example:** App development 32 exam questions × 30% missed ≈ 10; Setup 7 × 60% ≈ 4. Formula: points at risk = exam questions × share you miss.
- **Check result sample:** 6/10, points at risk 13 / 7 / 5 / 0 (total 25, sum of rounded values). Landing section 2 used −10 / −4 / −3 / −1 (offered to align; not decided).
- **Mocks and LCD:** LCD sample 47/60 → 50/60 after improvement; mock grid sample flagged 07, 14, 23, 27, 52; blank 33, 46, 59; current 23; timer 00:21:40; submit → 47/60; progress 312 → 332 of 400.
- **Plan fixture:** today Mon 21 Dec 2026, exam Sun 24 Jan 2027 (34 days); minutes Mon 45 · Tue 45 · Wed 0 · Thu 45 · Fri 30 · Sat 120 · Sun 120 (6 h 45 a week); mocks Sun 10 Jan, Sat 16 Jan, Sun 17 Jan; Fri 22 and Sat 23 Jan reviews only; a mock needs a day with ≥ 105 minutes.
- **Reviews of missed questions:** after 1, 3 and 7 days; a wrong answer goes back to 1 day.
- **Price:** $24 per exam placeholder (spec range $19–29), one payment, 12 months of access, nothing renews.
- **Refunds:** full refund within 14 days if fewer than two mocks started ("started" = pressed "Start the clock"). Path: Account → Receipts → Request refund.
- **Guests:** progress kept on the device, 30 days after the last answer (`GUEST_TTL_DAYS = 30`).
- **Reference codes:** `#B2C-0142` (Application development; question "A new cartridge's templates never render on the storefront. Where is the cartridge path set?"; correction: "Option C's reason said dw.json sets the cartridge path."), `#B2C-0217` (Data management; outdated source link; Winter '27 recheck), `#B2C-0325` (rescored yes, 27 Nov 2026).
- **Releases:** Summer '26 ✓, Winter '27 ✓, Spring '27 in review. Sample recheck counts "60 rechecked · 2 updated · 0 retired · 12 added" (samples; real counts are computed).
- **Sample person:** guest email `ahmed@gmail.com`, masked `a***@gmail.com`.
- **Browser storage keys:** the full, current list is `src/config/storage.ts`. A test fails if the code uses a key that is not listed there. A pre-paint head script sets `data-rl-state` attributes so personalised UI never shifts layout.

## 5. Where the work stands

### 5.1 Landing page (11 sections): reference images and build briefs done
| # | Section | Brief file |
|---|---|---|
| 1 | Hero: the hardware switch, intro timeline, lever refusal | `Readyline_Hero_Build_Prompt.md` |
| 2 | Ticker, interactive question phone, Points vs Percent ranking phone | `Readyline_Section2_Build_Prompt.md` |
| 3 | Code reading: 3 tabs (Controllers, ISML, SFRA), 2×2 options, "what happens" diagrams | `Readyline_Section3_Build_Prompt.md` |
| 4 | "See it work": 6-step pinned tour, "What if" Setup drag | `Readyline_Section4_Build_Prompt.md` |
| 5 | Four ready rules, pinned story, playground toggles | `Readyline_Section5_Build_Prompt.md` |
| 6 | Home bento: phone → bento Flip, linked cards | `Readyline_Section6_Build_Prompt.md` |
| 7 | Mock exam grid and submit → 47/60 | `Readyline_Section7_Build_Prompt.md` |
| 8 | Trust and changelog: flood reveal, lifecycle strip | `Readyline_Section8_Build_Prompt.md` |
| 9 | Popular course guides as **product cards** (not subscriptions), site-wide cart, vote card | `Readyline_Section9_Build_Prompt.md` |
| 10 | FAQ: dealt cards, ask box, FAQPage JSON-LD | `Readyline_Section10_Build_Prompt.md` |
| 11 | Final call to action (switch reaches READY), footer, site-wide asset wrap-up | `Readyline_Section11_Build_Prompt.md` |

### 5.2 App screens (from the product spec): reference images and build briefs done
| # | Screen | Brief file |
|---|---|---|
| 1 | Question card (shared component: contexts q1, check, guide, mock) | `Readyline_QuestionCard_Build_Prompt.md` |
| 2 | Exam page `/exams/[slug]` | `Readyline_ExamPage_Build_Prompt.md` |
| 3 | All exams `/exams` | `Readyline_AllExams_Build_Prompt.md` |
| 4 | 10-question check | `Readyline_Check_Build_Prompt.md` |
| 5 | Continue your check banner | `Readyline_ContinueBanner_Build_Prompt.md` |
| 6 | Points-at-risk result | `Readyline_CheckResult_Build_Prompt.md` |
| 7 | Plan setup | `Readyline_PlanSetup_Build_Prompt.md` |
| 8 | Plan preview + account offer | `Readyline_PlanPreview_Build_Prompt.md` |
| 9 | Study guide overview | `Readyline_GuideOverview_Build_Prompt.md` |
| 10 | Study guide section (reading page) | `Readyline_GuideSection_Build_Prompt.md` |
| 11 | Pricing (subgrid-aligned rows, exam picker → cart) | `Readyline_Pricing_Build_Prompt.md` |
| 12 | Trust pages `/method`, `/corrections`, `/updates`, `/refunds` | `Readyline_TrustPages_Build_Prompt.md` |
| 13 | Contact `/contact` | `Readyline_Contact_Build_Prompt.md` |
| 14 | Privacy and Terms | `Readyline_PrivacyTerms_Build_Prompt.md` |
| 15 | Report a question (dialog) | `Readyline_ReportDialog_Build_Prompt.md` |
| 16 | Not found, error, offline, maintenance | `Readyline_StatusPages_Build_Prompt.md` |

**Next:** screens 17 to 30, the signed-in screens. Their detail files are in `docs/screens/`. Follow the loop in §1.2.

### 5.3 Open questions (not decided by the user)
- ~~Should the landing page switch its chartreuse primary button to mint?~~ Done: the landing page uses mint.
- Align landing section 2's points-at-risk numbers (−10/−4/−3/−1) with the result page (13/7/5/0)?
- Every old brief uses mint #7CF2B0: replace with #A6E9C5 / hover #93DFB6 before handing it to a coding agent.
- Many "decisions to confirm" lists at the end of each brief (support address, providers, release dates, legal values, rate limits, retention periods, authors and checkers).

---

## 6. Format: reference image prompts

### 6.1 The chat reply around the prompts
1. One or two sentences: how many images and what each shows; which earlier images to attach.
2. **Decisions** as short paragraphs or bullets with bold lead-ins (e.g. "**Sample data matches the Corrections page.**"), including any accessibility adjustment to the spec and why.
3. One heading per image, then the prompt in its own code block.
4. **Notes:** placeholders to replace, sample counts verified, what's left for the build brief (things that can't be shown in an image).

### 6.2 Image types
| Type | Frame |
|---|---|
| Desktop page body | 1440 px wide, **NO site header and NO footer**, 4:5, 2048×2560 (long pages) or 16:10, 2560×1600 (short pages like 404) |
| States reference sheet | 4:5, 2048×2560, components stacked with JetBrains Mono 13 px slate captions ("sheet labels, not UI") |
| Phone | 390 × 844 pt rendered at 1290×2796 (9:19.5), no device frame, status bar "9:41", signal, battery |
| Dialog | Desktop page body with the dialog open (plus backdrop) |

Usually: Image A = the main page in a filled-in state; Image B = a states sheet (sent/success, every validation and error message, empty states); Image C = phone or a variant (e.g. signed in).

### 6.3 The prompt structure (always in this order, every prompt standalone)
```
SCREEN NAME (URL) · Readyline (page body only)

[Format] What it is, frame size, ratio, pixels. "with NO site header and NO footer". "Flat front-on UI render, no browser frame, no device mockup. Pixel-crisp, every word legible."

[Anchor] Which earlier images to attach and exactly what to match from each (typefaces, card style, borders, radii, mint button, clouds, calm look). What NOT to include (no stickers, no scribbles, no 3D, no photos…).

[STYLE LOCK] "Colours only:" every hex with its role in brackets. Which colours are NOT allowed in this image. "Flat colour, no gradients." Type: which font for which role. Radii and shadows.

[Placeholder chip] (only when values are undecided) exact look of the dashed "To confirm" pill and "Never fill it with a made-up value."

[Layout] Container width; then top to bottom with vertical positions as % of frame height (e.g. "3–14% — TOP BAND"), every element with font, size, colour, alignment, spacing, and its EXACT text in quotes. States of controls (selected, focused, disabled, cursor position). Sample data.

[Focal point] The one thing the eye should land on.

[Negatives] "No site header, no footer, …" plus everything that must not appear for this screen (no chatbots, no fake counts, no Salesforce logo, no tangerine text, no chartreuse, no gradients, no glow, no purple, no extra text). End with: "Only the quoted text, spelled exactly."
```

Rules:
- Never write "same as previous". Restate the colours, fonts and rules in every prompt.
- Quote every visible string. Keep strings short enough to render.
- Give precise numbers (px, %, hex). Name selected/focused/disabled states.
- Sample data must be consistent with §4 and with earlier screens (same reference codes, same email).
- For states sheets, every caption is a sheet label (mono 13 px slate, letter-spaced) and the instruction says so.
- Errors in images: error borders and icons #E5532A, message text navy, never colour alone.

### 6.4 Full example: Contact page, Image A (mint corrected)

The reply that went with it (shortened):

> Here are two prompts: **Image A** (the contact page with the form being filled in, with "A question or answer" chosen so the optional reference-code field shows) and **Image B** (the sent state and every validation message). Attach the pricing image and the /refunds image.
>
> **One accessibility adjustment:** your spec says the character count "turns tangerine" when the message is too long. Small tangerine text on white is too faint to read reliably, so in Image B the count turns **bold navy** with a tangerine alert icon, and the textarea gets a tangerine border.

```
CONTACT (/contact) · Readyline (page body only)

[Format] The page body of a desktop web page at 1440 px width, with NO site header and NO footer. 4:5, 2048×2560. Flat front-on UI render, no browser frame, no device mockup. Pixel-crisp, every word legible.

[Anchor] Attach the pricing page image and the /refunds image. Match their typefaces, card style, borders, radii, mint button, the faint flat clouds in the top band and the calm look. No stickers, no scribbles, no 3D, no photos, no chat bubbles or chatbot widgets.

[STYLE LOCK] Colours only: navy #032D60 (text, borders on focus) · page/cloud #F3F8FF (background) · white #FFFFFF (cards, inputs) · pale blue #E3EFFF (icon squares, soft fills) · sky blue #0B5FD9 (text links) · light cyan #8ED0FF (faint top-band clouds at 30%) · MINT #A6E9C5 (the "Send message" button; navy text) · slate #4A5B78 (hints, secondary text) · border #C9D3E0 (cards) · field border #7D8DA6 (inputs). No tangerine in this image. No chartreuse. Flat colour, no gradients. Type: Cabinet Grotesk Extrabold (H1, card titles), General Sans (body, labels, inputs), JetBrains Mono (eyebrow, the email address, the character count). Card radius 28 px, inputs 12 px, pills fully rounded, soft shadows.

[Layout, content column 1120 px, centred; top to bottom, % of frame height]

3–14% — TOP BAND (cloud background, three faint cyan clouds), centred:
  – eyebrow, JetBrains Mono 14 px slate, letter-spaced: "CONTACT"
  – H1, Cabinet Grotesk Extrabold 56 px navy: "Ask us anything."
  – sub-line, General Sans 19 px slate: "A person replies within one working day."

17–33% — QUICK ANSWERS: a small mono 12 px slate label "QUICK ANSWERS" and three white link cards in a row (each about 357 px wide, 24 px gap, 20 px radius, 1 px border, soft shadow, 24 px padding). Each card: a 40 px pale-blue rounded icon square with a navy line icon, a navy General Sans 18 px semibold question, a slate 15 px answer, and a sky underlined link with "→" at the bottom:
  – flag icon — "Found a mistake in a question?" — "Use Report on the question. It goes straight to the person who checks it." — "How questions are checked →"
  – return-arrow icon — "Want a refund?" — "Full refund within 14 days if you started fewer than two mocks." — "Refund rule →"
  – shield icon — "Is this official?" — "No. We're independent." — "Our method →"

36–41% — EMAIL ROW, centred: slate 16 px "Or email us directly:" then the address as a sky underlined link in JetBrains Mono 17 px "support@readyline.example", then a small navy-outlined pill button with a copy icon: "Copy".

44–96% — THE FORM: a white card, max width 640 px, centred, 28 px radius, 1 px border, soft shadow, 36 px padding. Fields stacked with 24 px between them; each label in General Sans 15 px semibold navy above its control:
  1. "Topic" — a native select (52 px tall, 12 px radius, 1.5 px #7D8DA6 border, a navy chevron at the right) showing the selected value "A question or answer".
  2. "Your email" — an input (52 px, 1.5 px #7D8DA6 border) containing "ahmed@gmail.com".
  3. "Message" — a textarea (about 180 px tall) with a 2 px NAVY focus border (it is the focused field), containing the text: "Your explanation for #B2C-0217 links to an older page. Is the answer still right after Winter '27?" with a text cursor at the end. Under its bottom-right corner, JetBrains Mono 13 px slate: "98 / 2000".
  4. "Reference code (optional)" — an input (52 px) containing "#B2C-0217", with a slate 13 px hint under it: "Shown on every question, next to Report."
  – the full-width MINT #A6E9C5 pill button, 56 px tall, navy General Sans semibold 17 px: "Send message"
  – under it, centred, slate 13 px: "We use your email only to reply." followed by a sky underlined "Privacy".

[Focal point] The form card with the mint "Send message" button.

[Negatives] No site header, no footer, no chat widget, no chatbot, no "online now" dot, no agent avatars, no phone number, no social icons, no CAPTCHA, no newsletter checkbox, no pre-ticked boxes, no map, no photos, no "we reply in minutes", no tangerine, no chartreuse, no Salesforce logo, no mascots, no gradients, no glow, no purple, no extra text. Only the quoted text, spelled exactly.
```

Notes that went after it: the sample message links back to #B2C-0217 (the Corrections and Updates sample), and "98 / 2000" matches the sample text exactly (verified by counting); not drawn: the honeypot field and the rate limit (the build brief covers them).

---

## 7. Format: build briefs

### 7.1 File and chat reply
- **File name:** `Readyline_<Screen>_Build_Prompt.md`, sent as a file (attach display). Caption: "Build brief for {screen}. Attach the screen spec and {n} images with it."
- **Chat reply after sending:** a short summary, not a recap:
  - **Fixes to your images** (bullets, each fix in plain words);
  - **Main points** (the safeguards and behaviours that matter);
  - **Gaps I filled that need your OK** / **Your decisions** (new copy, proposals, open values).

### 7.2 The brief structure (sections in this order; numbering can shift)
1. **Title + intro:** "Build the {screen} … The screen spec (`N. Name`) is the **source of truth**. The attached images are the visual reference (file names). Where they disagree, **the spec wins**." Then **the core rule(s)** in one or a few lines. Then: "When you are done, output an **Asset Request** (format at the end)." and "Do not generate images. Do not use stock images or external image URLs."
2. **Ground rules:** URL/route and how it's built (static, server, dialog), where it's linked from, the **Never** list, the motion rules for this zone, **tokens** (every hex with its role), **fonts**, and **Reuse** (components built in earlier briefs).
3. **Fixes to the reference images:** a table `# | In the image | Build it as`, then "Everything else matches."
4. **Config / data model:** TypeScript config objects or data shapes that hold every value shown (one source of truth), plus build checks that fail on unsafe values.
5. **Layout and components:** a section per page or component: exact layout, sizes, copy, states, props (TSX signatures), responsive behaviour.
6. **Behaviour:** validation (a table of cases with exact messages), states (empty, sent, error, offline, limits), focus management, server endpoints and payloads, security (honeypot, rate limits, header injection, idempotency), privacy (what is and isn't stored or logged).
7. **Motion and micro-interactions:** a table `Element | Behaviour` with durations, easings, what triggers what, and "Reduced motion: everything instant".
8. **Responsive**, **Search and metadata** (titles, structured data, index/noindex, canonical), **Accessibility** (landmarks, headings, labels, live regions, contrast ratios).
9. **Tests:** unit, build checks, Playwright (each behaviour, phone, reduced motion, 200% zoom, no-JS where relevant, text assertions for banned claims, an axe scan).
10. **Acceptance checklist:** `- [ ]` items.
11. **"When you are done: output an ASSET REQUEST"** with:
   - **A. Required assets** (often "none": built in code; confirm or justify);
   - **B. Optional assets** (file name · use · size · background · notes, plus a ready-to-paste image prompt per asset in its own code block; the brief states what each prompt must say: attach which reference image, which colours only, exact quoted title, and the negatives);
   - **C. Decisions to confirm** (every open value, new copy you wrote, proposals in the spec).

### 7.3 Full example: the Contact page build brief (mint corrected)

The full brief follows, exactly as delivered, with the mint corrected to #A6E9C5 (hover #93DFB6).

````markdown
# Build brief: Readyline `/contact` (for a coding agent)

Build the **contact page**: one way to reach a person, a stated reply time, and shortcuts for the common reasons people write. The screen spec (`13. Contact`) is the **source of truth**. The two attached images are the visual reference (`Clean_Contact_Support_Form_Interface.png` = the page, `Readyline_UI_States_Reference_Sheet.png` = the sent state and every error). Where they disagree, **the spec wins**.

The core rule: **email first, a person replies, and we never promise more than we can keep.** The page is an email address and a short form that sends an email. Nothing more. When you are done, output an **Asset Request** (format at the end). This page is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

---

## 1. Ground rules
- **URL:** `/contact`. Prebuilt (static shell). The form posts to a server endpoint.
- **Linked from:** the footer and the FAQ ("Email support").
- **Never:**
  - a chatbot, a chat widget, an "online now" dot, agent avatars or anything that pretends to be a person;
  - a reply time faster than the configured one (§3);
  - a CAPTCHA (only if spam becomes a real problem, as a later decision);
  - a newsletter checkbox, marketing opt-in or pre-ticked box;
  - an automatic confirmation email to the address typed in (see §8: it would let anyone use our form to email strangers).
- **App-page motion rules:** CSS only, ≤ 200 ms, nothing that shakes or bounces. Reduced motion = no motion.
- **Tokens:**
  - navy #032D60 · page/cloud #F3F8FF · white · paleBlue #E3EFFF (icon squares) · sky #0B5FD9 (links) · cyan #8ED0FF (top-band clouds only) · **mint #A6E9C5** (the "Send message" button, the sent check; hover #93DFB6) · slate #4A5B78 · border #C9D3E0 (card borders only);
  - **new: `inputLine` #7D8DA6** for input, select and textarea borders. #C9D3E0 is only 1.5:1 on white, too faint to show where a field is; #7D8DA6 is 3.4:1;
  - **new: `errorLine` #E5532A** (a darkened tangerine) for error borders and alert icons. Tangerine #FF6A3D is 2.85:1 on white, below the 3:1 minimum for borders and icons; #E5532A is 3.75:1. **Error text is always navy.**
  - **No chartreuse.**
- **Fonts:** Cabinet Grotesk Extrabold (H1, "Sent."), General Sans (body, labels, inputs, card titles), JetBrains Mono (eyebrow, the email address, the character count, "QUICK ANSWERS").
- **Reuse:** `Sky` (top band), the stretched-link card pattern (from `/exams`), `normalizeRef` (from `/corrections`), the copy-to-clipboard helper (from the trust pages' copy-link), the site's line-icon set, the mint `Button` and the focus ring (2 px navy, 2 px offset).

## 2. Fixes to the reference images
| # | In the image | Build it as |
|---|---|---|
| 1 | Field borders are the pale card border | `inputLine` #7D8DA6, 1.5 px; focus 2 px navy |
| 2 | Error borders and alert icons in light tangerine | `errorLine` #E5532A |
| 3 | The count "2,140 / 2000" mixes number formats | No thousands separators anywhere: "2140 / 2000" |
| 4 | The mint button is a lighter mint in Image A and in "Server failed" | Exactly #A6E9C5 everywhere |
| 5 | A spell-check squiggle under "'27" in the message | Not part of the design. Leave the browser's spellcheck on; render nothing extra |
| 6 | "Refund rule →" card shows the refund rule as copy | Keep it, but read the 14 days and two mocks from `config/refunds.ts` |
| 7 | Disabled buttons drawn at 40% opacity | Keep the look, but use `aria-disabled="true"` (still focusable, explains why on press) instead of the `disabled` attribute (§6) |

Everything else matches. The sample text is correct: the message is exactly 98 characters and "Help pls" is 8.

## 3. Config (one source of truth)
```ts
// config/support.ts
export const SUPPORT = {
  email: "support@readyline.example",        // build warns while it ends in .example
  replyPromise: "within one working day",     // also used by the landing FAQ and the sent state
  workingDays: { tz: "TBD", days: [1,2,3,4,5] }, // decision to confirm
  topics: [
    { value: "question", label: "A question or answer", showsRef: true },
    { value: "account",  label: "My account" },
    { value: "payment",  label: "Payment or receipt" },
    { value: "refund",   label: "Refund" },
    { value: "other",    label: "Something else" },
  ],
  message: { min: 20, max: 2000 },
  rateLimit: { perDevicePerHour: 5, proposal: true }, // spec marks 5/hour as a proposal
} as const;
```
- The landing FAQ and this page both read `replyPromise`, so the promise can't drift.
- A **build check** fails if `replyPromise` contains "minutes", "hour", "instant" or "24/7".

## 4. Page layout (`app/contact/page.tsx`)
Content column 1120 px, centred, on the page background.

1. **Top band** (`Sky`, three faint clouds), centred:
   - eyebrow "CONTACT" (mono 14 px slate, letter-spaced);
   - H1 "Ask us anything." (Cabinet Grotesk 56 px / 36 px phone, navy);
   - sub-line "A person replies {replyPromise}." (General Sans 19 px slate).
2. **Quick answers** (`<section aria-labelledby>`): the mono 12 px slate label "QUICK ANSWERS" (it is the section's heading, as a visually styled `h2`), then three `QuickAnswerCard`s in a row (24 px gap):
   | Icon | Title | Text | Link |
   |---|---|---|---|
   | flag | "Found a mistake in a question?" | "Use Report on the question. It goes straight to the person who checks it." | "How questions are checked →" → `/method#steps` |
   | return arrow | "Want a refund?" | "Full refund within {days} days if you started fewer than {mocks} mocks." | "Refund rule →" → `/refunds` |
   | shield | "Is this official?" | "No. We're independent." | "Our method →" → `/method` |
   - White card, 20 px radius, 1 px border, soft shadow, 24 px padding; a 40 px paleBlue icon square with a navy line icon; title General Sans 18 px semibold navy (an `h3`); text slate 15 px; a sky underlined link pinned to the bottom (cards in a row share one height, links aligned).
   - **The whole card is clickable** via the stretched-link pattern on the link.
3. **Email row**, centred: slate 16 px "Or email us directly:" · the address as a sky underlined `mailto:` link in JetBrains Mono 17 px · a `CopyButton` (a navy-outlined pill, copy icon, "Copy").
   - The `mailto:` carries a subject only: `?subject=Readyline%20support`. Never a body.
4. **`ContactForm`**: a white card, max width 640 px, centred, 28 px radius, 1 px border, soft shadow, 36 px padding (§5).

## 5. `ContactForm`: fields and behaviour
`<form method="post" action="/api/contact" noValidate>`. It works **without JavaScript** (the server returns the page with the sent state or the errors). With JavaScript it submits by `fetch` and swaps in place.

Fields, 24 px apart, labels General Sans 15 px semibold navy above their controls:

| Field | Control | Rules |
|---|---|---|
| **Topic** | native `<select name="topic">`, 52 px, 12 px radius, a navy chevron | Options from `SUPPORT.topics`. Default "A question or answer". Prefill from `?topic=` (only if it matches an option) |
| **Your email** | `<input type="email" name="email" required autocomplete="email" inputmode="email">`, 52 px | Prefilled (and editable) if signed in. Valid = a native email **plus** a dot in the domain, so "ahmed@gmial" fails. Trim spaces |
| **Message** | `<textarea name="message" required rows>`, ~180 px, vertical resize only | 20–2000 characters. **No `maxlength`** (a paste would be cut silently). Live count under the bottom-right corner (§5.1) |
| **Reference code (optional)** | `<input name="ref" autocomplete="off">`, 52 px; hint slate 13 px "Shown on every question, next to Report." | **Rendered only while Topic = "A question or answer".** Normalise on blur with `normalizeRef` (`b2c0217` → `#B2C-0217`). Prefill from `?ref=`. If the topic changes away, the field hides and **its value is kept** (and restored if the topic comes back) but not sent |
| **Honeypot** | `<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true">` inside a visually hidden wrapper | Real people never fill it (§8) |

- **Button:** a full-width mint pill, 56 px, navy General Sans semibold 17 px, "Send message". While sending: the label becomes "Sending…", the button is `aria-disabled`, and a second press does nothing.
- **Under the button,** centred, slate 13 px: "We use your email only to reply." + a sky underlined "Privacy" (→ `/privacy`).
- **Optional ref code validation (an addition, not in the spec):** if filled and it doesn't match the code format after normalising, show "Check the code. It looks like #B2C-0142." Confirm this wording (§13C).

### 5.1 Character count
- JetBrains Mono 13 px slate, `"{n} / 2000"`, no thousands separators.
- **Count code points** (`[...text].length`) with one shared helper used by the client **and** the server, so they always agree.
- Over 2000: the count turns **bold navy** with a small `errorLine` alert icon before it, the textarea gets the 2 px `errorLine` border, the button becomes `aria-disabled`, and "Shorten your message to send it." shows under the button (navy 14 px).
- Screen readers: the count is linked to the textarea by `aria-describedby`. A polite live region announces **only at thresholds** (when 100 left, at the limit, when over and when back under), not on every keystroke.

### 5.2 Validation messages (exact copy)
| Case | Where | Message |
|---|---|---|
| Email missing or invalid | under the email field | "Enter an email we can reply to." |
| Message under 20 | under the message field | "Tell us a little more (20 characters or more)." |
| Message over 2000 | under the button | "Shorten your message to send it." |
| Too many sends | a notice above the button | "You've sent several messages. We'll reply to those first." |
| Server failed | a notice above the message field | "Couldn't send. Email us at {email} instead." (the address is a `mailto:` link). **The typed message stays in the box** |

- **Inline field errors:** a 2 px `errorLine` border, then a row with a 16 px `errorLine` alert icon and navy 14 px text; `aria-invalid="true"`, the message linked by `aria-describedby`.
- **Notices** (too many sends, server failed): a white row with a 4 px `errorLine` left edge, an alert icon and navy 14 px text; `role="alert"`.
- **When to validate:** on submit, never while typing the first time. After a field has shown an error, re-check it on input so the error clears as soon as it's fixed. On a failed submit, move focus to the **first** invalid field.
- **Never colour alone:** every error has an icon and words.

### 5.3 Sent state
- The form card's contents are replaced by: a 48 px mint circle with a navy check; "Sent." (Cabinet Grotesk 28 px navy, an `h2` with `tabindex="-1"`, **focused** on arrival); navy 17 px "We'll reply to {masked} {replyPromise}."; a navy-outlined pill "Send another".
- **Masking:** the first character + "***" + "@" + the full domain (`ahmed@gmail.com` → `a***@gmail.com`). One-character local parts show just "***@domain".
- **"Send another"** restores an empty form (the topic and email kept, the message and ref cleared) and focuses Topic.
- Reloading after a send shows the empty form (no resubmit). The no-JS path uses Post/Redirect/Get to `/contact?sent=1` with the masked address in a short-lived signed cookie, **never in the URL**.

## 6. Disabled buttons
Use `aria-disabled="true"` plus the 40% look, not the `disabled` attribute, so keyboard and screen-reader users can still reach the button and hear why. Pressing it while aria-disabled does not submit; it moves focus to the reason (the "Shorten…" text or the too-many-sends notice).

## 7. Motion and micro-interactions (≤ 200 ms, CSS only)
| Element | Behaviour |
|---|---|
| Quick answer card | hover/focus-within: border → navy, shadow a little deeper, `translateY(-2px)`, 150 ms; the link underline 1 → 2 px |
| Copy button | press: `scale(.97)` 100 ms; the icon and label swap "Copy" → check + "Copied" for 2 s (text swap, no animation); polite announcement "Email address copied". If the clipboard API is unavailable, select the address text and show "Press Ctrl+C to copy" (⌘C on Mac) |
| Fields | focus border `inputLine` → 2 px navy, 120 ms; no glow |
| Reference code reveal | the row appears with a 150 ms fade and height expand; focus stays on Topic |
| Errors | appear instantly; **no shake** |
| Send button | hover #93DFB6, 120 ms; press `scale(.98)` 100 ms; "Sending…" swaps text |
| Form → sent | 150 ms cross-fade of the card contents; the card height eases to the new height (200 ms); the check stroke draws in 200 ms |
| Reduced motion | all of the above are instant |

## 8. Server: `POST /api/contact`
- **Validate everything again on the server** with the same helpers and limits; reject unknown topics; strip CR and LF from the email and ref (no header injection); refs must match the code format.
- **Honeypot filled → pretend success** (return the sent state) and send nothing; count it in the spam metric.
- **Rate limit:** 5 sends per hour per device (`rl:contact-sends` in localStorage holds timestamps for the client message) **and** on the server per IP and per email address (the real limit; return 429 → the too-many-sends notice). Optional extra signal: a hidden render timestamp; submissions faster than 2 s count as likely spam (decide in §13C).
- **Send** through an `EmailProvider` interface (the provider is not chosen; ship a console/dev adapter):
  - to `SUPPORT.email`; **Reply-To** = the user's address; From = our own sending address;
  - subject: `[Readyline] {topic label}{ · ref}`;
  - body: topic, email, ref, message, the signed-in account id if any, the page and app version. Plain text.
- **No confirmation email to the user** (see §1). The sent state is the confirmation.
- **Privacy:** the email is used only to reply. Don't add it to any list. Don't write message bodies to application logs. Retention of sent messages is the email provider's; confirm in §13C.
- **Failure** (provider error or timeout after 10 s) → 502 → the server-failed notice; the typed text stays.

## 9. Responsive
- **≥ 1024:** as in Image A.
- **< 1024:**
  - the top band H1 36 px;
  - the quick answer cards stack (full width, 12 px gap);
  - the email row wraps (the address on its own line, Copy beside it);
  - the form card full width with 20 px padding;
  - the select, inputs and button stay ≥ 48 px tall;
  - on phones the email field keeps `inputmode="email"`;
  - the page holds at 200% zoom with no horizontal scroll.

## 10. Accessibility
- One `h1`; "QUICK ANSWERS" an `h2`; card titles `h3`; "Sent." an `h2`.
- Every field has a visible `<label for>`; "(optional)" is part of the label text; required fields use `required` and `aria-required`.
- Errors as in §5.2; the first invalid field gets focus.
- The email link says it opens email (visually hidden "(opens your email app)").
- Contrast: navy on white 14:1; slate on white 6.9:1; sky links underlined; navy on mint 9.7:1; `inputLine` 3.4:1; `errorLine` 3.75:1.
- Touch targets ≥ 44 px.

## 11. Search and metadata
- Title "Contact | Readyline". Description: "Ask us anything. A person replies {replyPromise}."
- `ContactPage` structured data with the organisation's `contactPoint` (`contactType: "customer support"`, `email`). No phone number, no hours unless decided.
- Indexable, canonical `/contact`. URLs with `?topic=`/`?ref=` canonicalise to `/contact`.

## 12. Tests
- **Unit:** the code-point counter (emoji count as 1, same result client and server); email validation (`ahmed@gmial` fails, `a@b.co` passes, spaces trimmed); masking; `normalizeRef`; topic prefill only for known values.
- **Build:** the `.example` email warning; the `replyPromise` banned-words check.
- **Playwright:**
  - the page matches Image A (top band, three cards with equal heights, the email row, the form);
  - the reference field shows only for "A question or answer" and keeps its value when the topic changes back;
  - the copy button (and its fallback);
  - each validation case in §5.2 shows the exact copy, the icon and `aria-invalid`, and focus goes to the first invalid field;
  - over 2000: the count, the border and the aria-disabled button; pressing it focuses the reason;
  - too many sends (6th send in an hour) and the server 429;
  - server failure keeps the typed message;
  - the sent state: the masked address, focus on "Sent.", "Send another";
  - the honeypot returns success and sends nothing;
  - **JavaScript off:** submit, errors and the sent state all work (PRG, no address in the URL);
  - reduced motion; 200% zoom; phone layout;
  - **text assertions:** no "chat", "online", "minutes", "24/7", "CAPTCHA", no checkbox inputs on the page;
  - an axe scan with no serious violations.

## 13. When you are done: output an ASSET REQUEST

Reply with a section titled **"Asset Request: Contact"**:
- **A. Required assets:** this page is designed to need **none** (icons from the site's line-icon set; clouds from `Sky`). Confirm that, or justify any you added.
- **B. Optional assets:** for example `og-contact.png` (1200×630). For each: file name · use · size · background · notes, plus a ready-to-paste image prompt in its own code block. The prompt must say to attach Image A; use only navy #032D60, cloud #F3F8FF, paleBlue #E3EFFF, mint #A6E9C5 and white; quote the title "Ask us anything." exactly; and end with the negatives: no Salesforce logo, no people, no chat bubbles, no headsets, no badges, no gradients, no extra text.
- **C. Decisions to confirm:**
  - the real support address and the sending address;
  - the email provider;
  - the working-day definition (time zone and days) behind "within one working day", and who staffs it;
  - the rate limit (5 per hour per device is a proposal) and whether to add the 2-second timing check;
  - the optional reference-code error wording;
  - how long sent messages are kept, and the Privacy page wording that matches it;
  - whether the FAQ's "Email support" links should prefill a topic (`/contact?topic=…`).
````

---

## 8. Mistakes to avoid

### 8.1 Visual direction (what the user rejected)
- **Warm paper / beige editorial look:** called "AI slop, bland and flat". Don't go back to it.
- **Dark background with orange glow:** called "even more of an AI slop". No dark-mode glow aesthetics, no neon, no glassmorphism, no purple-blue gradients, no sparkles, no floating 3D blobs.
- **Pale, timid colour:** "still pale, not unique". The landing palette is bold (sky, navy, mint, tangerine); the app pages are calm but crisp (navy text, mint actions), never washed out.
- **Losing the Salesforce hint:** the colour scheme must subtly point to Salesforce (sky blue, navy, clouds) without logos.
- **Generic SaaS layouts:** the target is award-level and tactile (the hardware switch), inspired by learning sites like Achievable and Brilliant for the hero, PocketPrep for sections, and ForceDigest / CertPlusPlus for how the offer is presented. Never copy them.

### 8.2 Colour and contrast
- **Mint is #A6E9C5** (hover #93DFB6). Never #7CF2B0 or #6EE8A4.
- Never the old neon green; never mint text; never tangerine text; never text on tangerine or tangerine text on blue.
- Don't use #C9D3E0 for input borders (1.5:1, invisible): inputs use #7D8DA6.
- Don't use #FF6A3D for error borders or icons (2.85:1): use #E5532A. Error text is navy.
- Don't put a thin mint tick on white (1.4:1): use a mint circle with a navy tick.
- Run the contrast script for every new pair.

### 8.3 Image drift to catch when the user sends generated images
- **Numbers that don't add up:** 58% instead of 57% for 8 of 14, wrong points at risk (−5 instead of −4), a chart value that disagrees with the LCD, mock grid marks that don't match the warning text, counts that don't match the sample text length.
- **Typos in code and copy** (e.g. `getVieewData` → `getViewData`), double spaces, a space before a full stop after a chip.
- **Wrong fonts:** monospace on non-code answers, display font on reference codes.
- **Wrong colours:** lighter or darker mint, sky-blue contents links (should be navy), pale field borders, triangle alert icons (use the circled "!").
- **Layout drift:** misaligned pricing rows (fix with CSS subgrid), popovers in the wrong place, tags overlapping, bars of different track lengths, a top band not aligned with the body, an offline bar drawn inside a card.
- **Invented UI:** extra buttons, close icons not in the spec, chat widgets, ratings, badges, wrong switch labels (e.g. "DONE").
- **Focus drawn on the wrong element** (on a label instead of the group).
- Always add these to the "Fixes to the reference images" table instead of asking for a new image, unless the image is unusable.

### 8.4 Content and honesty
- Never invent names, credentials, addresses, laws, release dates, former exam names, retention periods or counts. Use null config + "To confirm" chips + build gates.
- Sample rows (e.g. corrections) are **fixtures only**; production must start empty and a test must prove no fixture rows ship.
- Never promise more than can be kept ("within one working day" lives in one config value; banned words like "minutes", "24/7" fail the build).
- No "you will pass", no percentiles, no fake social proof, no email gates, no was-prices, no countdowns, no pre-ticked boxes, no "by visiting you agree" banners, no automatic confirmation emails to addresses typed into public forms (they can be abused to email strangers).
- Answers never in the HTML before checking; reports never auto-publish; a person checks every report.
- Write new copy only when the spec has a gap, and list it under "decisions to confirm".

### 8.5 Accessibility and engineering
- Use `aria-disabled`, not `disabled`, on primary buttons, so users can reach them and hear why.
- No `maxlength` on textareas with a visible limit (it silently cuts pastes); show the over-limit state instead.
- Count characters in code points with one shared helper on client and server.
- Validate on submit; re-check on input after an error; focus the first invalid field; never colour alone; never shake.
- Personalised UI uses the pre-paint script: zero layout shift.
- Work without JavaScript where a form is involved (Post/Redirect/Get), never put personal data in URLs.
- Seven-segment displays can't draw a capital R: use "Err".
- Status pages return real status codes (404, 503), never 200.

### 8.6 Process
- Don't ask the user to pick styles, palettes or layouts: decide and explain briefly.
- Don't write "same as previous" in a prompt: every prompt stands alone.
- Don't skip the Asset Request at the end of a brief; 3D items are generated images (on #808080 grey), never built in 3D.
- Don't recap steps in chat; give the fixes, the main points and the decisions.
- Keep sample data consistent with §4 and earlier screens; if a new screen needs a new sample, make it agree with everything before it.
- Don't add legal, licensing or terms-of-service commentary beyond what the spec itself asks for.
