# Guest screens: everything a visitor can use without an account

**Building the signed-in screens (17 to 30)? Read this file, then `SIGNED-IN.md`.**

Draft, 21 December 2026. One file per screen. Header and footer are left out: they are the ones already built for the landing page.

Source of truth for rules and numbers: `docs/product-spec.md`. If a brief here disagrees with the spec, the spec wins until it is changed. Copy in "quotes" is draft wording.

## The screens

| # | Screen | URL | File |
|---|---|---|---|
| 0 | Home | `/` | Built (`docs/sections/`) |
| 1 | Question card (shared piece) | inside 2, 4, 10 | `01-question-card.md` |
| 2 | Exam page with question 1 | `/exams/[exam]` | `02-exam-page.md` |
| 3 | All exams | `/exams` | `03-exams-list.md` |
| 4 | 10-question check | `/exams/[exam]/check` | `04-check.md` |
| 5 | Continue your check | banner + `/exams/[exam]/check` | `05-resume.md` |
| 6 | Points at risk (result) | `/exams/[exam]/check/result` | `06-points-at-risk.md` |
| 7 | Plan setup | `/exams/[exam]/plan` | `07-plan-setup.md` |
| 8 | Plan preview + free account offer | `/exams/[exam]/plan/preview` | `08-plan-preview.md` |
| 9 | Study guide overview | `/exams/[exam]/guide` | `09-guide-overview.md` |
| 10 | Study guide section | `/exams/[exam]/guide/[section]` | `10-guide-section.md` |
| 11 | Pricing | `/pricing` | `11-pricing.md` |
| 12 | Method, Corrections, Updates, Refunds | `/method` `/corrections` `/updates` `/refunds` | `12-trust-pages.md` |
| 13 | Contact | `/contact` | `13-contact.md` |
| 14 | Privacy, Terms | `/privacy` `/terms` | `14-legal.md` |
| 15 | Report a question (dialog) | over 1, any page | `15-report-dialog.md` |
| 16 | Not found, error, offline | any | `16-errors.md` |

`[exam]` is `b2c-commerce-developer` or `agentforce-sales-consultant`. `[section]` is a section slug, for example `application-development`.

## The guest path

```
Home ──► Exam page: question 1 ──► 10-question check ──► Points at risk ──► Plan setup ──► Plan preview ──► free account
              ▲                          │ (closed)                │
              └──── Continue banner ◄────┘                         └──► Study guide (any time, no account)
```

## Rules every screen follows

**Look.** Until `DESIGN.md` is locked (CLAUDE.md §7: the question screen is the first Hallmark screen), use the landing tokens in `src/app/globals.css`:

| Token | Hex | Use on these screens |
|---|---|---|
| sky | `#0B5FD9` | Exam page top band, links on light backgrounds |
| navy | `#032D60` | Text, dark panels, secondary buttons |
| cloud | `#F3F8FF` | Page background for app-like screens (check, result, plan) |
| white | `#FFFFFF` | Cards |
| mint (token still named `chartreuse`) | `#A6E9C5` | The one primary button, "correct", "ready". Text on it is always navy |
| tangerine | `#FF6A3D` | "Wrong", "weak", "not yet". Fills and dots, never body text on sky |
| cyan | `#8ED0FF` | Secondary highlights, large text on navy only |
| pale blue | `#E3EFFF` | Quiet fills, selected rows |
| slate | `#4A5B78` | Secondary text on light backgrounds |

Fonts: Cabinet Grotesk for headings, General Sans for body, JetBrains Mono for labels and codes, DSEG7 only for score digits.

**Sizes.** Every screen is checked at 375, 768 and 1440 px wide. Phone first: answers and the main button sit in the lower half of the screen, within thumb reach. Tap targets at least 44 × 44 px.

**Speed.** Public pages (2, 3, 9–14) are prebuilt. App-like screens (4–8) load the next question before it is needed. No GSAP, Three.js or large images on 4, 5, 6, 7, 8 (spec §6). Motion uses CSS or `motion/react`. Answer feedback ≤ 0.2 s. Keyboard never waits for animation.

**Background.** Pages 2, 3, 9, 11, 12 and the 404 may start with `<Sky tone="…" />` in their top band. Screens 4–8 and the report dialog have no clouds: calm, like an exam.

**Accessibility.** Full keyboard use, visible focus ring (2 px navy on light, 2 px white on dark, 2 px offset), screen-reader labels, colour never alone for right/wrong (icon + word), `prefers-reduced-motion` turns every movement into an instant change, text zoom to 200 % without loss.

**Guest data.** Without an account, progress lives on this device only (`localStorage`, one key per exam, versioned). When the learner makes a free account, it moves into the account. Nothing personal is collected from a guest. No advertising trackers.

**Honesty.** No invented numbers, reviews, logos, countdowns or pass rates. "Not affiliated with Salesforce" appears on every exam, pricing and checkout screen. Exam facts show the date they were last checked against the official guide.

**First-party events** (for spec §11, no third-party trackers): `q1_answered`, `check_started`, `check_question_answered`, `check_finished`, `result_viewed`, `plan_setup_done`, `plan_preview_viewed`, `account_offer_clicked`, `report_sent`, `guide_quick_check_answered`.

## Landing links to repoint once these exist

The landing page links to anchors on the exam page that do not exist yet. Point them at the real screens:

| Landing link | Today | Should go to |
|---|---|---|
| Hero "Try question 1" | `/exams/b2c-commerce-developer#check` | `/exams/b2c-commerce-developer#question-1` |
| See it work: Check "Build my plan" | `…#plan` | `/exams/b2c-commerce-developer/check` (a plan needs a check first) |
| See it work: Plan | `…#calendar` | `/exams/b2c-commerce-developer/check` |
| See it work: Drill guide link | `…/guide#controllers-and-routes` | `…/guide/application-development#controllers-and-routes` |
| See it work: Reviews, Mock, Verdict | `#reviews`, `#mock`, `#booking`, `#drill?section=setup` | `/pricing` until the signed-in screens exist. `#drill?section=setup` is not a valid link (a query after `#`) |

## Still open

1. Should one or two of the five Application development questions in the B2C check be code-reading questions? The spec keeps code reading from guests, but it is our main difference.
2. Who writes and checks questions (needed for the method page and the "checked by" line).
3. Price: the landing page shows $24; the spec says $19–29, to confirm.
4. Exact wording of the exam names and the "not affiliated" notice (a lawyer's view, spec §12).
