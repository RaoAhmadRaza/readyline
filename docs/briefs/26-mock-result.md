# Build brief: screen 26, Result: ready or not yet (for a coding agent)

Build the page a learner sees after a full mock. It answers one question: "Can I book the exam?"

**Source of truth:** `docs/screens/26-mock-result.md`, plus the lead's decisions in section 2.1. **Visual reference:** the approved images in `references/screens/`:

| File | Shows |
|---|---|
| `26-mock-result-desktop.png` | Mock 2, not yet, desktop |
| `26-mock-result-phone.png` | Mock 2, not yet, phone |
| `26-mock-result-ready-desktop.png` | Mock 3, ready, desktop |
| `26-mock-result-ready-phone.png` | Mock 3, ready, phone |
| `26-mock-result-states.png` | Mock 1, below the pass mark, scoring, result too old |

If they disagree, this order wins: the lead's decisions, `docs/product-spec.md`, the screen's file, this brief, `docs/design-handover.md`, the images.

**Core rules**

1. The answer comes first, in one sentence, and is never hidden by an animation.
2. The server works out the verdict. The browser only shows it, and only after the mock is finished.
3. Every number comes from the mock server, the exam data or `src/config/`.
4. "Not yet" and "Ready" get the same layout, size and motion.

**Labels:** *New wording* = text that is not in the screen's file. *Default* = my choice for an open question. Section 14 lists both.

---

> **Updated on 29 December 2026 with the lead's later decisions and what was built.** The answer and the four rules come from `readyAnswer()` in `src/lib/ready.ts`, the sections from `src/lib/strength.ts`, the switch from `src/components/ready-switch/`, and the section names from the exam data. This screen doesn't write any of them again, so it always agrees with Home. Where section 5 still shows an older section name or drawing, this note wins.

## 1. Ground rules

### 1.1 Start from the right branch

`screen-26-mock-result`, from the latest `main`. Screen 25 and its sample mock server are merged.

### 1.2 Route and files

URL: `/exams/[exam]/mocks/[attempt]/result`. The folder is named `[slug]`.

| File | Holds |
|---|---|
| `src/app/(app)/exams/[slug]/mocks/[attempt]/result/page.tsx` | Login check, 404, redirect, metadata, `<Suspense>` |
| `src/mocks/mock-exam/results.ts` | New. Reads the finished mock and the one before it; named samples (4.3). `import "server-only"` |
| `src/components/mock-result/logic.ts` | Pure rules and wording. No server-only import, so `node:test` can load it |
| `src/components/mock-result/*.tsx`, `mock-result.css` | Everything on screen. CSS prefix `mock-result-`, in `@layer components` |
| `tests/mock-result.test.mjs`, `tests/e2e/mock-result.e2e.mjs` | Tests |

`.result-` and `src/components/result/` belong to the check result (screen 6). `.mock-` belongs to the landing page. `.mock-exam-` belongs to screen 25. Don't restyle any of them.

Before writing the page, read the guides on Cache Components, streaming and preserving UI state in `node_modules/next/dist/docs/app/`.

### 1.3 Limits

- The `(app)` layout adds the menu and the offline bar. Don't build, import or draw them.
- **Don't change** the question card, the menu, `src/lib/`, `globals.css`, `package.json` or another screen. Section 11 lists the one change that needs an OK first.
- You may add one line to `src/config/storage.ts` (section 7.2).
- No new packages. No GSAP, Motion, Three.js, `<Sky />` or large images.

### 1.4 Never

"You failed" · confetti · a predicted pass chance · "you will pass" · comparison with other learners · a price or upsell above the answer · red · a padlock or "coming soon" label.

### 1.5 Tokens

The images use the exact token colours, so sample nothing from them.

| Name | Hex | Used for |
|---|---|---|
| navy | `#032D60` | Text, outlines, score track, ticks, focus ring |
| cloud | `#F3F8FF` | Page |
| white | `#FFFFFF` | Cards, switch panel, ring around the score dot |
| pale blue | `#E3EFFF` | Empty part of tracks and bars, loading shapes |
| slate | `#4A5B78` | Secondary text |
| border | `#C9D3E0` | Card borders, dividers, lever slot, lamp that is off |
| input line | `#7D8DA6` | Outline of tracks and bars, lever |
| mint | `#A6E9C5`, hover `#93DFB6` | Main button, ✓ circle, READY lamp, bars at 60% or more. The CSS variable is `--color-chartreuse` |
| tangerine | `#FF6A3D` | NOT YET lamp, dot in the "Not yet" pill, bars under 60%. Never text |
| LCD | screen `#B9C4A6`, rim `#A7B392`, digits `#1F2A14` | Score |

Card: white, 1 px border, 28 px radius, shadow `0 1px 2px rgb(3 45 96 / .06), 0 8px 24px rgb(3 45 96 / .08)`.

Fonts: `--font-display` for the title and headings, `--font-body` for the rest, `--font-mono` for the line above the title only, `--font-lcd` for the score.

### 1.6 Reuse

| Need | Use |
|---|---|
| Login | `requireAccount` from `src/mocks/learner.ts` |
| The attempt | `getAttempt`, `statusOf`, `resultUrlOf`, `hasSample` from `src/mocks/mock-exam/store.ts` |
| Pass mark, ready line, weights, exam name | `getExamPage(slug)` from `src/data/exams/pages.ts`: `passScore`, `readyScore`, `sections`, `shortName` |
| Rule numbers | `READY` in `src/config/ready.ts`: 60%, 14 days, 2 in a row |
| How many mocks exist | `QUESTION_BANK.mocks` in `src/config/questionBank.ts` |
| Dates | `todayIn`, `daysBetween` from `src/components/plan/logic.ts` |
| LCD font, preloaded | `resultLcd` from `src/components/result/fonts.ts`, set up as `.result` does in `result.css` |
| Tick | `CheckIcon` from `src/components/question/icons.tsx` |

**Section bars:** `RiskList` from screen 6 shows marks at risk, opens rows and links to check questions, so it doesn't fit. Match its look and write a small list here. **LCD:** `Lcd` in `src/components/hero/` needs the landing page's `fan.css` and its digits are written by script. Draw a small tile here, because the count-up must be CSS only.

---

## 2. Fixes

### 2.1 The lead's decisions (they win over the images)

| # | In the image | Build it as |
|---|---|---|
| 1 | Mock 1: "Not yet. One good mock so far, and Setup is under 60%." | "Not yet. One good mock so far." |
| 2 | Mock 1, rule 1: "46, one good mock so far" | Pill "Not yet", proof "46, one more to go" |
| 3 | Mock 1, rule 3: pill "Not yet" and "Setup 4 of 7, 57%, needs 5" | "Checked after mock 2". No tick, no pill |
| 4 | Mock 1 button "Practise Setup" | Correct. Keep it |
| 5 | The Setup bar is marked only by colour and the 60% line | Add the words "Under 60%" beside its percentage |
| 6 | Small text on the phone images is about 13 px | Never under 13 px. Use the sizes in section 5 |

### 2.2 Other problems in the images

| # | In the image | Build it as |
|---|---|---|
| 7 | Each state on the states sheet shows only part of the page. A and D have no section bars, B has no rules | Every finished result has all parts: line above the title, answer, score, button, four rules, sections, look back, small print |
| 8 | The states sheet has no "B2C COMMERCE DEVELOPER · MOCK 1" line | Show it in every state, also while scoring |
| 9 | "A · MOCK 1", "C · STILL SCORING" and similar | Labels for the reader. Don't build them |
| 10 | D says one mock is left, but it shows mock 3 of 3. Its heading also differs from Home's | "Take one more mock" shows only when a mock is really left. Otherwise use "no mocks left" (6.4). Heading as on Home, with the image's sentence below it (6.1) |
| 11 | Sections run by marks lost only | The order of `sectionStrength()`, as on Home: sections under 60% first, then the most marks at risk |
| 12 | On phones the dashed 60% line runs down through the text between the bars | Draw it on each bar only, 6 px above and below. The label "60%" shows once, above the first bar. Desktop keeps one line, because only bars are in that column |
| 13 | Desktop: content starts 40 px inside the first card, but 32 px inside the other two | 40 px in all three |
| 14 | Phone: the "Ready" title is smaller than the "Not yet" title | The same size |
| 15 | Desktop title is 48 px, which fits these two sentences only | 44 px, so every sentence fits on two lines |
| 16 | "Counting your answers..." with three full stops | "Counting your answers…" with one ellipsis character |
| 17 | Scoring shows only the first card | Hold the space of the two lower cards as well, so nothing jumps |
| 18 | "9:41", signal and battery | They belong to the phone. Don't build them |
| 19 | No "Not affiliated with Salesforce" line, which the project requires on every page | A second small line at the end: "Independent. Not affiliated with Salesforce." |

Every score, percentage, bar length and marker position in the images was checked. All other numbers are right.

---

## 3. The rules

All of this lives in `logic.ts` as pure functions. "Previous" is the mock before this one. Compare exact values, never rounded percentages: `right * 100 >= READY.sectionMinPct * of`.

### 3.1 The four rules

`readyAnswer()` decides them. This page only adds the long rule names, takes "Not yet · " off the proof (the pill says it) and adds ", needs 9" to a weak section.

| Rule | Situation | Proof | Status |
|---|---|---|---|
| "Two mocks in a row at {45} or more" | Both good | "46, then 47" | ✓ |
| | This one good, no good one before it | "46, one more to go" | Not yet |
| | This one below | "35, needs 45" | Not yet |
| "Both made of unseen questions" | None repeated / some repeated | "0 repeated" / "3 repeated" | ✓ / Not yet |
| "No section under {60%} over both mocks" | One mock | "Checked after mock 2" | None |
| | All pass: the weakest section | "Setup 10 of 14, 71%" | ✓ |
| | One fails: the weakest section | "Setup 8 of 14, 57%, needs 9" | Not yet |
| "Latest mock under {14} days old" | Under 14 days / 14 or more | "Today", "4 days ago" / "16 days ago" | ✓ / Not yet |
| | An older result (6.6) | Its own date: "16 January" | As it was that day |

### 3.2 The sentence

Also from `readyAnswer()`, in the lead's fixed order: below the ready line, one good mock so far, weak section, repeated questions, mock too old. It is split over two lines after "Not yet." or "Ready. Two good mocks,".

Lines this page adds under it: "{Section} is costing you the most." when the score is below the ready line (the section with the most marks lost), and the line of 6.1 when only the age is in the way.

### 3.3 The next step

The first row that fits wins:

| # | When | Button | Goes to |
|---|---|---|---|
| 1 | The learner has finished a newer mock | "See your latest result" | That result |
| 2 | Ready | "Get ready for exam day" | `/exams/{slug}/exam-day` |
| 3 | The exam comes before the learner can be ready (6.5) | "Move my exam date" and "Make the best of the days left" | See 6.5 |
| 4 | Only another mock can help, and one is left | "Take one more mock" | `/exams/{slug}/mocks` |
| 5 | Anything else | "Practise {section}" | `/exams/{slug}/practice?section={id}` |

- **Row 4** means: this score is at the ready line or above and no section is under 60% (over both mocks, or in this mock when it is the only one).
- **The section in row 5** is the one named in the sentence. If none is named: the section under 60% that lost the most marks, or else the section that lost the most marks. After mock 1 with 46 this gives Setup.
- `{id}` is `application-development`, `data-management`, `setup` or `work-with-a-b2c-site`, as in the study guide's addresses.

### 3.4 Under the score

"8 above the pass mark, 2 above the ready line." · "4 below the pass mark, 10 below the ready line." · "3 above the pass mark, 3 below the ready line." When a difference is 0: "Exactly on the pass mark, 6 below the ready line." or "6 above the pass mark, exactly on the ready line."

### 3.5 Section rows

- Order and percentages: `sectionStrength()` for this one mock (2.2, row 11).
- Share of the exam: `weight` from the exam data.
- Change: "same as mock 1", "1 more than mock 1", "2 fewer than mock 1". On a first mock, only "26 of 32".
- Under 60% in this mock: tangerine bar and the words "Under 60%". Otherwise a mint bar.
- **This mock and both mocks can disagree.** With 6 of 7 and then 4 of 7, Setup is under 60% here but 71% over both. When a section is on different sides of 60%, add one line under the heading: "The rule counts both mocks: Setup is 10 of 14, 71%." Without it, the page seems to contradict itself.

### 3.6 Section names

Always read from the exam data, never typed: "Application development", "Data management using Business Manager", "Work with a B2C site", "Setup". The mock bank of screen 25 reads them there too.

---

## 4. Data

### 4.1 The page

In this order, in `page.tsx`:

1. `export const instant = false`, then `await requireAccount()`.
2. Unknown exam → `notFound()`. No such attempt, another learner's attempt, or an attempt for another exam → `notFound()`. All look the same.
3. Attempt not finished, also when its time is up → `redirect` to `/exams/{slug}/mocks/{attempt.id}`. Screen 25 then finishes it. Send no score and no section name.
4. Finished → render `<main>` and, inside it, `<Suspense fallback={<Counting />}>` around an async part that calls `getMockResult`.

Do steps 1 to 3 **outside** the Suspense, so a missing mock is a real 404. Around `getMockResult`, catch errors and show "Couldn't load" (6.3). Don't wrap `notFound()` or `redirect()` in that `try`.

Metadata: title "Mock 2 result · Readyline", `robots: { index: false, follow: false }`. Never put the score in the title.

### 4.2 What the result needs

```ts
export type SectionScore = { id: string; name: string; weightPct: number; right: number; of: number };

export type FinishedMock = {
  attempt: string;
  number: number;
  right: number;
  total: number;
  sections: SectionScore[];
  /** Calendar day in the learner's time zone, "2027-01-16". */
  finishedOn: string;
  /** Questions the learner had seen before. */
  repeated: number;
};

export type ResultInput = {
  exam: { slug: string; name: string; passScore: number; readyScore: number };
  mock: FinishedMock;
  previous: FinishedMock | null;
  /** The newest finished mock, when it isn't this one. */
  newer: { attempt: string } | null;
  today: string;
  examDate: string | null;
  mocksLeft: number;
};
```

`resultView(input: ResultInput): ResultView` returns ready-made texts, positions and links. Only `ResultView` reaches a client component. It never contains a question, an option, a reason, a reference code or a right answer.

- Time zone and exam date: `account.plans[slug]?.inputs`. If there is no plan, use `UTC` and `null`. If `noDate` is true, the date is `null`.
- `mocksLeft` = `QUESTION_BANK.mocks` minus finished mocks, never under 0.
- **An older result is a record.** Rule 4 is then judged on the day that mock was finished, not today, and its proof is always the date: ✓ "16 January".

### 4.3 Sample data

The mock server holds one attempt, mock 2, and no history. `results.ts` adds the rest.

**The real path:** the learner submits `/mocks/sample`, and screen 25 opens this page with the attempt's real id. Its score comes from `attempt.result`. The mock before it is mock 1 from the table in `SIGNED-IN.md`, finished 6 days earlier. Submitting the sample unchanged must show image 1.

**Named samples** open each state without taking a mock. `results.ts` answers them itself, before it asks `getAttempt`, so the page needs one lookup function. Like `sample`, they exist only when `hasSample()` is true. Each has its own fixed "today". The exam date is 24 January 2027 unless the row says otherwise.

| Address ends with | Mock | Today | Shows |
|---|---|---|---|
| `mocks/sample-1/result` | 1: 46 | 10 Jan 2027 | One good mock |
| `mocks/sample-2/result` | 2: 47 | 16 Jan | Not yet, Setup |
| `mocks/sample-3/result` | 3: 50 | 17 Jan | Ready |
| `mocks/sample-below/result` | 1: 35 (16, 9, 5, 5) | 10 Jan | Below the pass mark |
| `mocks/sample-old/result` | 3: 50, one of 4 mocks left, no exam date | 2 Feb | Ready, but too old |
| `mocks/sample-used/result` | 3: 50, none left, no exam date | 2 Feb | Too old, no mocks left |
| `mocks/sample-soon/result` | 2: 47, finished 23 Jan | 23 Jan | Exam before ready |
| `mocks/sample-earlier/result` | 2: 47, with mock 3 finished | 17 Jan | An older result |
| `mocks/sample-scoring/result` | 2: 47 after 5 seconds | 16 Jan | Still scoring |
| `mocks/sample-failed/result` | Fails once for each account, then 2: 47 | 16 Jan | Couldn't load |

Section results, as Application development (32), Data management using Business Manager (14), Setup (7), Work with a B2C site (7): mock 1 is 26, 10, 4, 6. Mock 2 is 26, 11, 4, 6. Mock 3 is 27, 11, 6, 6.

Sign in first: `/dev/sign-in?next=/exams/b2c-commerce-developer/mocks/sample-2/result`.

---

## 5. Layout

Two layouts: **1024 px and wider**, and **below 1024 px**. Tablets use the phone layout in one column, at most 720 px wide. Use the same HTML for both.

Order: answer, rules, sections, look back, small print.

### 5.1 Answer

| Part | 1024 px and wider | Below 1024 px |
|---|---|---|
| Page | Content 1120 px wide, 24 px side space, 48 px above, 96 px below | 16 px side space, 24 px above, 48 px below |
| Container | Card, 40 px padding | No card: straight on cloud, 16 px inner side space, so its text lines up with the text in the cards |
| Columns | 320 px, 40 px gap, the rest | One column |
| Line above the title | In the right column, above the title. JetBrains Mono 14 px, slate, capitals (CSS), spacing .1em | First, above the switch. 13 px, spacing .08em |
| Title (`h1`) | Cabinet Grotesk 44/52 px | `clamp(26px, 7.7vw, 30px)`, line height 1.2 |
| Extra line | 18 px slate, 12 px under the title | 16 px |
| Switch | 320 × 188 px | 235 × 140 px |
| Divider | 1 px, 48 px above and below | None |
| LCD | 240 × 104 px, 6 px rim, 14 px radius, digits 48 px | 200 × 86 px, 5 px rim, digits 40 px |
| Score line | Right column, beside the LCD | Under the LCD, full width |
| Sentence under it | 18 px navy, 24 px under the labels | 16 px |
| Main button | Under the LCD, 56 px tall, at least 320 px wide, 48 px above | Full width, 52 px tall, 24 px above |

On phones, put 24 px between the parts. Without JavaScript or motion the page must look finished.

A long button text such as "Practise Consulting and implementation strategies" makes the button wider on desktop and wraps to two centred lines on phones.

### 5.2 Switch

`SmallSwitch` from `src/components/ready-switch/`, as on Home. It is a picture, not a control. The motion in 7.1 is added from `mock-result.css`; the component isn't changed.

### 5.3 Score line: `ScoreLine`

- Track 12 px tall, fully rounded, pale blue, 1 px `#7D8DA6` outline. Navy fill up to the score.
- Dot: 20 px navy with a 3 px white ring, centred on the score. It lies above the ticks.
- "Pass 39" sits above the track, "Ready 45" below it, so they never touch. 14 px semibold, each with a 2 × 12 px navy tick.
- Position is `value / total`: pass 65%, ready 75%, 47 is 78.3%. For Agentforce Sales Consultant, 44 and 50 give 73.3% and 83.3%.

### 5.4 The four rules: `RuleList`

Heading "The four rules": Cabinet Grotesk 26 px (22 px on phones). Rows have 1 px dividers.

| | 1024 px and wider | Below 1024 px |
|---|---|---|
| Card padding | 40 px | 24 px top and bottom, 16 px sides |
| Row | At least 72 px. Rule on the left, proof right-aligned, status in a 132 px column on the right | Rule, then proof under it. Status on the right, centred |
| Rule | 18 px semibold navy | 16 px |
| Proof | 16 px slate | 14 px |
| ✓ | 28 px mint circle with a navy tick | 24 px |
| "Not yet" | White pill, 36 px tall, 1.5 px navy outline, 10 px tangerine dot, 16 px semibold | 30 px tall, 14 px text |

"Checked after mock 2" takes the proof's place. Its status column stays empty but keeps its width.

### 5.5 Sections: `SectionBars`

Heading "Sections in this mock", same style.

**1024 px and wider.** Rows at least 66 px tall with dividers. Columns: name 248 px, bar (the rest), percentage 88 px, detail 230 px right-aligned; 24 px gaps.

- Name 18 px semibold, and under it "53% of exam" in 15 px slate.
- Bar 14 px tall, fully rounded, pale blue, 1 px `#7D8DA6` outline. The fill has a straight right edge.
- Percentage 18 px bold, and under it, when needed, "Under 60%" in 14 px semibold navy.
- Detail "26 of 32 · same as mock 1", 16 px slate.
- One dashed navy line, 2 px wide, through all bars at 60%, with "60%" in 14 px semibold above it.

**Below 1024 px.** Each row has three lines, 20 px between rows, no dividers:

1. Name (16 px semibold) on the left. On the right "Under 60%" (14 px semibold), then the percentage (16 px bold).
2. The bar, 14 px tall, with its own piece of the dashed line.
3. "26 of 32 · same as mock 1" on the left, "53% of exam" on the right, 14 px slate.

A long name wraps. It never pushes the percentage out.

### 5.6 Look back and small print

- "See all 60 questions" and "Gap report": white pills, 1.5 px navy outline, 52 px tall (48 px on phones), 16 px semibold, centred side by side with a 16 px gap (12 px). Below 360 px they stack. 64 px above them (24 px).
- The 60 is `mock.total`.
- Small print, centred, slate, 15 px (14 px): "This is our practice result, not a Salesforce score or a promise that you will pass." Under it: "Independent. Not affiliated with Salesforce."

---

## 6. States

### 6.1 The finished results

| Sample | Sentence | Under the score | Rules 1, 2, 3, 4 | Main button |
|---|---|---|---|---|
| `sample-1` | "Not yet. One good mock so far." | "7 above the pass mark, 1 above the ready line." | Not yet "46, one more to go" · ✓ "0 repeated" · "Checked after mock 2" · ✓ "Today" | "Practise Setup" |
| `sample-2` | "Not yet. Setup is under 60%." | "8 above the pass mark, 2 above the ready line." | ✓ "46, then 47" · ✓ "0 repeated" · Not yet "Setup 8 of 14, 57%, needs 9" · ✓ "Today" | "Practise Setup" |
| `sample-3` | "Ready. Two good mocks, no weak section." | "11 above the pass mark, 5 above the ready line." | ✓ "47, then 50" · ✓ "0 repeated" · ✓ "Setup 10 of 14, 71%" · ✓ "Today" | "Get ready for exam day" |
| `sample-below` | "Not yet. You're 10 below the ready line." + "Application development is costing you the most." | "4 below the pass mark, 10 below the ready line." | Not yet "35, needs 45" · ✓ "0 repeated" · "Checked after mock 2" · ✓ "Today" | "Practise Application development" |
| `sample-old` | "Not yet. Your latest mock is 16 days old." + "You were ready on 17 January. Take one more mock to be sure." | As mock 3 | ✓ · ✓ · ✓ · Not yet "16 days ago" | "Take one more mock" |

The switch shows READY only when all four rules pass. "Too old" shows NOT YET. Add the year to a date only when it isn't this year.

### 6.2 Still scoring: `Counting`

- `h1` "Counting your answers…" in the title's place, inside a wrapper with `role="status"`. Don't put the role on the `h1`: it would stop being a heading.
- Pale blue shapes for the switch, sentence and button. An empty LCD and an empty track.
- Empty cards in the size of the rules and sections cards.
- No shimmer, no spinner. When the result arrives, nothing already on screen moves.

### 6.3 Couldn't load

The answer area shows `h1` "We have your answers.", the line "The result will be here shortly." and the button "Try again". No rules, sections or look back. "Try again" calls `router.refresh()` in a transition. While it runs, the button has `aria-busy` and more presses do nothing. If it fails again, the message stays.

### 6.4 No mocks left

When the learner isn't ready and none is left, show "You've used all 3 mocks." in slate just above the button. The button is always "Practise {section}", never "Take one more mock". If the result is only too old, the line under the title is just "You were ready on 17 January."

### 6.5 The exam comes before the learner can be ready

- **Mocks still needed:** 1 if this mock is at the ready line or above and has no repeated question, otherwise 2.
- **Free days:** the days after today and before the exam day, one mock a day.
- The state shows when free days < mocks needed, and the exam is tomorrow or later.

The sentence stays the same. Above the buttons: "Your exam is on 24 January. That's too soon to get to ready." Then "Move my exam date" (mint, to `/exams/{slug}/my-plan`) and "Make the best of the days left" (outlined, to the practice link of 3.3 row 5). Both have the same size: side by side on desktop, stacked on phones.

### 6.6 An older result

Keep its own sentence, rules and numbers. Under the title: "You've finished a newer mock." The button is "See your latest result".

### 6.7 Not finished, not found, offline

Not finished: goes to the mock (4.1). Not found: the site's 404. Offline: the shared bar shows. The open page keeps working, because everything is already on it.

---

## 7. Motion

CSS only. The page waits for no animation: all text, rules and numbers are there from the start.

### 7.1 The result motion, 1.6 seconds, once

| Time | What moves |
|---|---|
| 0–700 ms | The LCD counts from 0 to the score. The track fills and the dot travels with it. Same easing for all three |
| 500–1140 ms | Section bars fill, each 400 ms, 60 ms apart |
| 1100–1350 ms | The lever starts upright and moves once, to its side. No bounce |
| 1250–1400 ms | The lamp on that side lights. Until then both are off |
| 1400–1600 ms | The main button and any line just above it fade in |

Easing `cubic-bezier(.2, 0, 0, 1)`. Same times for "Not yet" and "Ready". Animate only `transform` and `opacity`, plus the counter below. The button keeps its space from the start.

**Fills** slide in: a full-width fill inside a track with `overflow: hidden`, moved with `translateX`. Don't scale it. **The dot** sits at the right end of a wrapper as wide as the track and placed one width to its left, so moving it never makes the page wider.

**The count-up** uses a CSS counter. Register the property at the top level of the CSS file, outside `@layer`:

```css
@property --mock-result-score { syntax: "<integer>"; inherits: true; initial-value: 0; }

.mock-result-now::before { counter-reset: mock-result var(--mock-result-score); content: counter(mock-result); }
.mock-result[data-intro="play"] .mock-result-now { animation: mock-result-count 700ms cubic-bezier(.2, 0, 0, 1) backwards; }
@keyframes mock-result-count { from { --mock-result-score: 0; } }
```

Set the real score inline (`style={{ "--mock-result-score": 47 }}`). The digits sit in a right-aligned box two digits wide, so "/60" never moves. Draw the slash with CSS, because DSEG7 has none. Browsers without `@property` show the final score.

### 7.2 When it plays

- It plays when the learner arrives **from inside the site**, as from screen 25. A refresh, bookmark or typed address opens finished. This also avoids a flash of the finished page before the animation starts.
- It plays **once for each attempt**. Remember it in `localStorage` as `rl:mock-result-seen:{attempt}`, written when the page appears. If storage is blocked, open finished.
- Add to `src/config/storage.ts`: `{ key: "rl:mock-result-seen:{attempt}", where: "localStorage", purpose: "functional", why: "Plays a mock result's animation once", lifetime: UNTIL_CLEARED }`.
- The finished page is the default. A small client component sets `data-intro="play"` on the page's root element:

```tsx
const noSubscribe = () => () => {};
// false while a server-rendered page starts up, true when the learner came from another page
const isFromInside = useSyncExternalStore(noSubscribe, () => true, () => false);
const [isPlaying, setIsPlaying] = useState(() => isFromInside && !hasSeen(attempt));
```

- Remove `data-intro` after 1.6 s, on a skip and when the component's effects are cleaned up. Next keeps left pages hidden in the document, and CSS animations start again when such a page is shown. Without this, Back would replay it.

### 7.3 Skipping

Any `pointerdown`, `keydown` or `wheel` jumps to the end at once.

- Listen on `window`, in the capture phase, passive. Never call `preventDefault`: a menu link or Tab still does its normal job.
- Ignore `event.repeat`, so an Enter still held from "Submit my mock" doesn't skip.
- While the motion plays, the main button has `pointer-events: none`. A tap on the empty space where it will appear skips, and doesn't open the next page.

### 7.4 Everything else

| Element | Behaviour | Time |
|---|---|---|
| Main button | Hover colour `#93DFB6`; press `scale(.98)` | 120 / 100 ms |
| Outlined buttons | Hover fill `#F7FAFF`; press `scale(.98)` | 120 / 100 ms |
| Scoring to result | Instant | 0 |
| Rules, bars, switch | No hover: they aren't controls | – |

**Reduced motion:** the finished page at once, no motion, and instant hover and press. Put every animation inside `@media (prefers-reduced-motion: no-preference)`. Still mark the result as seen.

---

## 8. Keyboard

- Tab order: main button (or both choices), "See all 60 questions", "Gap report". Nothing else on the page can be focused by Tab.
- All of them are real links, so Enter opens them. "Try again" is a button.
- No shortcuts of our own. The first key press during the motion skips it and also does its normal job.
- When the learner arrives from inside the site, move focus to the `h1` (`tabIndex={-1}`, `preventScroll`), also from the button that led here. Show no ring on the `h1`. On a refresh, leave focus alone.

---

## 9. Accessibility and speed

- One `<main>`, one `h1` in every state, and `h2` for the two cards. Rules and sections are lists.
- **Score:** the LCD and the track are `aria-hidden`. Hidden text: "Score: 47 of 60. Pass mark 39. Ready line 45." The visible sentence follows.
- **Rule status:** the ✓ has the hidden word "Met". The pill's text is "Not yet". Rule 3 after mock 1 reads "Checked after mock 2" and no status.
- **Section bars** are `aria-hidden`: the name, percentage, "Under 60%" and detail say everything.
- The count-up is never announced.
- Contrast: navy on white 13.56, navy on cloud 12.71, navy on mint 9.74, LCD digits 8.22, slate on white 6.87, slate on cloud 6.43, track outline on white 3.37. Mint on pale blue is only 1.20 and tangerine on pale blue 2.45, so a bar's length must never be the only way to read a value.
- Focus ring: 2 px navy, 2 px offset. Targets at least 44 px tall.
- 200% zoom and 320 px wide work without sideways scrolling. In high-contrast mode the lamps, bars and pill keep their outlines.
- Layout shift under 0.1, also from scoring to result. No images. The only client code is the motion, "Try again" and the links.

---

## 10. Links that don't work yet

Build them all with their final addresses. Use `prefetch={false}`. Don't hide, disable or label them.

| Link | Address | Screen | Today it opens |
|---|---|---|---|
| "Practise {section}", "Make the best of the days left" | `/exams/{slug}/practice?section=…` | 18 | A placeholder page |
| "See all 60 questions" | `…/result/questions` | 27 | 404 |
| "Gap report" | `…/result/report` | 27 | 404 |
| "Get ready for exam day" | `/exams/{slug}/exam-day` | 29 | 404 |
| "Take one more mock" | `/exams/{slug}/mocks` | 24 | A placeholder page |
| "Move my exam date" | `/exams/{slug}/my-plan` | 22 | A placeholder page |

"See your latest result" works.

---

## 11. Changes outside this screen

| File | Change |
|---|---|
| `src/mocks/mock-exam/store.ts` (screen 25) | `finishedAt`, set with the result to the earlier of now and `endsAt`. Rule 4 needs it. Only `result` says that a mock is finished |
| `src/mocks/mock-exam/bank.ts`, `logic.ts` (screen 25) | Section names come from the exam data |
| `src/components/mock-exam/mock-exam.css` (screen 25) | The page's own title fix is gone: the question card has it now |
| `src/mocks/home.ts` (screen 30) | The sample learner's mocks are exported as `sampleMocks()`, so Home and this page show the same table. Home doesn't change |
| `src/config/storage.ts` | One line, `rl:mock-result-seen:{attempt}` |

---

## 12. Tests

### 12.1 Unit: `tests/mock-result.test.mjs`

Import `./helpers/resolve-ts.mjs` first. It needs Node 22.15 or newer.

- Every row of 6.1: sentence, line under the score, four proofs and statuses, button text and address.
- Every row of the proof table in 3.1, and every row of 3.2 and 3.3.
- **Edges:** scores 44, 45 and 46; the pass mark exactly. A section at exactly 60% passes (9 of 15), one below fails. 59.5% never passes because of rounding.
- **Rule 4:** 0, 1, 13 and 14 days. A mock finished at 23:30 in Karachi counts as that day, not the UTC day.
- **Several failures:** the order of `readyAnswer()`. Its own tests are in `tests/home-screen.test.mjs`.
- After mock 1, rule 3 is never ✓ or "Not yet", also with 1 of 7.
- This mock and both mocks on different sides of 60%, both ways: the extra line shows.
- Order of sections for mocks 1, 2 and 3 and for 35, including the tie.
- Free days: exam in 1, 2 and 3 days with one and two mocks needed; exam today; no date.
- No mocks left never gives "Take one more mock".
- Agentforce Sales Consultant: 44 and 50, its own sections, nothing from B2C.
- `READY.mocksInRow` is 2. The words "Two" and "Both" depend on it, so a change must fail this test.
- No text contains "fail", "you will pass", "%" followed by "chance", or an exclamation mark. (The small print's "promise that you will pass" is the one exception.)

### 12.2 Nothing leaks (required)

- Before the mock is finished, the result address redirects. The response contains no score, section name or verdict. Test it running and with time up.
- The finished page's HTML and data contain no question text, option, reason or `#B2C-` code from the mock bank.
- Another learner's attempt and an unknown one give the same 404. A signed-out visitor goes to the login and back.
- After `npm run build`, the named samples answer 404.

### 12.3 Browser: `tests/e2e/mock-result.e2e.mjs`

Follow `mock-exam.e2e.mjs` (`PLAYWRIGHT_ROOT`, `BASE_URL`).

- **The real path:** submit the sample in screen 25, land here, see "Setup is under 60%." and 47. Back doesn't return to the finished mock.
- All ten named samples show the texts of section 6.
- **Motion:** plays after submitting; the title is visible in the first frame; finished within 2 s; not after a refresh, on a second visit, or with Back.
- **Skip:** a tap, a key and the wheel each end it at once. A tap where the button will appear opens nothing. A held Enter doesn't skip.
- Reduced motion and blocked storage: finished from the first frame.
- Scoring to result: layout shift under 0.1. "Try again" recovers `sample-failed`.
- Keyboard: the Tab order of section 8, and focus on the `h1` after submitting.
- Sizes 320, 375, 768, 1024 and 1440 px, and 200% zoom: no sideways scrolling, no text under 13 px, no overlap of "Pass", "Ready" and the 60% line with other text.
- An axe scan of every named sample with no serious problems.

### 12.4 Acceptance checklist

- [ ] All 19 fixes in section 2 are built
- [ ] Every state in section 6 has the exact wording
- [ ] Submitting the sample shows 47, and all numbers match `SIGNED-IN.md`
- [ ] The leak tests pass
- [ ] The motion plays once, takes under 2 s, and any tap or key skips it
- [ ] "Not yet" and "Ready" have the same layout and motion
- [ ] Nothing outside this screen changed except the files in section 11
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build` pass
- [ ] The pull request has screenshots at 375, 768 and 1440 px, the links of section 10, and "Choices I made"

---

## 13. Build order

1. `logic.ts` and the unit tests → every row in section 3 passes.
2. `results.ts` with the named samples, and `page.tsx` → 404, redirect and leak tests pass.
3. The finished page without motion, phone first → matches the images with the fixes.
4. The other states.
5. The motion.
6. Browser tests and the checklist.

No images or other assets are needed. All drawings are CSS or small inline SVGs.

---

## 14. Open questions and new wording

### 14.1 Questions

Answered by the lead: section names come from the exam data; "Take one more mock" after one good mock without a weak section; the sentence follows the fixed order of `readyAnswer()`.

Still open. None stops the build:

| # | Question | Built for now |
|---|---|---|
| 1 | When is it too late to be ready before the exam? | One mock a day, on the days between today and the exam (6.5) |
| 2 | Where does "Make the best of the days left" go? Screen 29 has the same choice | Practice, with the section chosen |
| 3 | What should an older result say after a newer mock? | Its own result, plus "You've finished a newer mock." (6.6) |
| 4 | A result is too old and no mock is left. What then? | Practice, and "You've used all 3 mocks." |
| 5 | "Shown once" is remembered in this browser only. Once on all devices needs the server | This browser |
| 6 | How does the server know that a question was seen before? | 0 in the sample; the real count comes with the database |

### 14.2 Choices made in this brief

List them in the pull request under "Choices I made".

- The title is there from the first moment. The switch moves 1.1 seconds later, in the order the file gives.
- The lever starts in the middle, so "Not yet" and "Ready" move the same distance.
- Tablets use the phone layout.
- The button isn't fixed to the screen on phones.
- Days are counted by the calendar in the learner's time zone.
- With several weak sections, the sentence names one and the rule lists all.
- Desktop title 44 px instead of 48 px.

### 14.3 New wording

| Text | Where |
|---|---|
| "Exactly on the pass mark" · "exactly on the ready line" | Under the score |
| "2 fewer than mock 1" | Section change |
| "The rule counts both mocks: Setup is 10 of 14, 71%." | Sections card (3.5) |
| "Your exam is on 24 January. That's too soon to get to ready." | 6.5 |
| "You've finished a newer mock." · "See your latest result" | 6.6 |
| "Mock 2 result · Readyline" | Browser tab |

"Application development is costing you the most." and "Take one more mock" come from the approved images. "You've used all 3 mocks." is from file 24. "Independent. Not affiliated with Salesforce." is used on other pages.

Only for screen readers: "Score: 47 of 60. Pass mark 39. Ready line 45." · "Met".
