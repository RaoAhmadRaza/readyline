# Build brief: screen 27, Look back and gap report (for a coding agent)

Build two pages a learner opens from a finished mock:

- **A. Look back:** every question of the mock, with the learner's answer, the right answer and the reasons.
- **B. Gap report:** one page to print or save, with what to do next. It never contains a question.

**Source of truth:** `docs/screens/27-look-back.md`, plus the lead's decisions in section 2.1. **Visual reference:** the approved images in `references/screens/`:

| File | Shows |
|---|---|
| `27-look-back-desktop.png` | A, desktop, filter "Wrong", question 11 open |
| `27-look-back-phone-list.png` | A, phone, the list |
| `27-look-back-phone-question.png` | A, phone, question 11 |
| `27-gap-report-screen.png` | B on screen |
| `27-gap-report-print.png` | B on A4, black and white |
| `27-states.png` | Nothing wrong, empty filter, access ended, corrected later, offline |

If they disagree, this order wins: the lead's decisions, `docs/product-spec.md`, the screen's file, this brief, `docs/design-handover.md`, the images.

**Core rules**

1. No question, answer, score or section name leaves the server before the mock is finished.
2. The gap report never contains a question, an option or an answer, on screen, in print or in the page's data.
3. The verdict, the rules and the section order are the result page's own. Don't work them out again.
4. Marks never rely on colour alone.

**Labels:** *New wording* = text that is not in the screen's file. *Default* = my choice for an open question. Section 14 lists both.

---

## 1. Ground rules

### 1.1 Branch

`screen-27-look-back`, from the latest `main`, after PR 8 (screen 24) is merged. Both screens use the mock server in `src/mocks/mock-exam/`.

### 1.2 Routes and files

| File | Holds |
|---|---|
| `src/app/(app)/exams/[slug]/mocks/[attempt]/result/questions/page.tsx` | A |
| `src/app/(app)/exams/[slug]/mocks/[attempt]/result/report/page.tsx` | B |
| `src/app/api/mocks/[attempt]/review/[n]/route.ts` | One question with its answer, for A |
| `src/components/look-back/` | A: components, `logic.ts` (pure), `types.ts`, `look-back.css` |
| `src/components/gap-report/` | B: components, `logic.ts` (pure), `gap-report.css` |
| `src/mocks/mock-exam/review.ts` | Server only: reads the finished attempt for both pages, and the samples |
| `src/mocks/mock-exam/topics.ts` | Server only: question number to guide topic (section 4.4) |
| `tests/look-back.test.mjs`, `tests/e2e/look-back.e2e.mjs` | Tests |

The folder `(app)` adds the login check, the menu and the offline bar. Don't build or import them. Copy the page pattern of `…/result/page.tsx`: `requireAccount()`, `getExamPage`, `notFound()`, `redirect`, and `robots: { index: false, follow: false }`.

CSS goes in `@layer components`, with the prefixes `look-back-` and `gap-report-`.

### 1.3 Limits

- Frontend with sample data only. No database, email or real login. No new package.
- **Don't change** `src/components/question/` (Minahil's), `src/components/report/`, `src/components/offline/`, `src/components/app-menu/`, `src/lib/`, `globals.css`, `layout.tsx` or another screen. Section 11 lists the only exceptions.
- **Not in this round:** time per question, notes, sharing with a manager.

### 1.4 Tokens

Same as screen 26 (`docs/briefs/26-mock-result.md`, section 1.5): navy `#032D60`, page `#F3F8FF`, white, pale blue `#E3EFFF`, slate `#4A5B78`, border `#C9D3E0`, input line `#7D8DA6`, mint `#A6E9C5` (hover `#93DFB6`), tangerine `#FF6A3D` (never text). Cards: 1 px border, 28 px radius, shadow `0 1px 2px rgb(3 45 96 / .06), 0 8px 24px rgb(3 45 96 / .08)`.

Fonts: `--font-display` for titles, `--font-body` for the rest, `--font-mono` for numbers, codes and the report's top line. Smallest text 13 px on screen. Targets at least 44 px. One mint button per view.

### 1.5 Reuse

| Need | Use |
|---|---|
| The finished mock, "not finished" redirect, sample names | `findResult` in `src/mocks/mock-exam/results.ts` |
| The attempt's questions, answers and flags | `getAttempt` in `src/mocks/mock-exam/store.ts` |
| Reasons and right answers | `answerKey` in `src/mocks/mock-exam/logic.ts`, then `score` in `src/mocks/verdict.ts` |
| The report's sentence, score words and rules | `resultView` in `src/components/mock-result/logic.ts` |
| Section order, percentages, "Under 60%" | `sectionStrength`, `percentOf` in `src/lib/strength.ts` |
| Practice address | `practiceHref`, `sectionSlug` in `src/components/home-screen/logic.ts` |
| Question and explanation | `QuestionCard`, read-only, as `src/components/result/ReviewView.tsx` uses it |
| Report dialog | `<ReportHost />`, once on page A |
| Connection | `src/components/offline/connection.ts` |
| Icons | `src/components/question/icons.tsx` |
| Access | `accessOf` in `src/mocks/mock-exam/list.ts`, `accessMonths` in `src/config/pricing.ts` |

---

## 2. Fixes

### 2.1 The lead's decisions

| # | Decision | Build it |
|---|---|---|
| 1 | Show how a blank question looks | "You left this blank", the right answer and all reasons (section 5.4) |
| 2 | A printed page gets read later | Rule 4's proof is the mock's date, "16 January", never "Today" or "3 days ago" |
| 3 | Section names | Read from the exam data: "Work with a B2C site", "Data management using Business Manager" |
| 4 | Section order in the report | The result page's order, weakest section first |
| 5 | Practice question counts (11, 12, 12) | Sample numbers only |
| 6 | Offline text for a question not opened yet | "Connect to open this question. Questions you already opened still show." |

### 2.2 What the images get wrong or don't show

| # | In the image | Build instead |
|---|---|---|
| 1 | Report: rule 4 says "Today" | "16 January" |
| 2 | No blank question, and no "–" row | Sections 5.2 and 5.4 |
| 3 | The menu isn't drawn | It is on both pages. On phones its tab bar stays at the bottom, and the "Previous / Next" bar sits directly above it |
| 4 | Phone question stops before its end | Below the reasons: source, guide link, "Practise this topic" |
| 5 | The report on a phone isn't drawn | Section 5.6 |
| 6 | "Practise this topic" is on the guide link's line | The card has no place for it there. Put it on its own row directly under the card's content (section 5.3) |
| 7 | "Source: Campaigns and promotions · checked 12 Dec 2026" | Invented. The bank says "Not chosen yet (draft)". Show what the server sends, never a made-up source |
| 8 | Third topic is "Jobs and scheduled scripts" | The rule in 4.5 gives "ISML templates": both lost one mark, and ISML comes first in the guide |
| 9 | Question 11 has its options in one fixed order | Each attempt has its own order. Letters follow what the learner saw, so "C" may be another letter |
| 10 | "readyline.example" | A placeholder. No web address is decided yet: use the domain of `supportEmail` in `src/config/site.ts`, so it changes in one place. Don't invent a real one |
| 11 | The print shows "✓ Met", the screen a mint circle | Both are right: the words are for black and white. On screen the circle also has hidden text "Met" |
| 12 | Report with a flag icon on desktop, a word on phones | Leave it to the question card |
| 13 | Rows cut the question with "…" by hand | Use CSS `text-overflow: ellipsis` on the real text |

---

## 3. Rules

### 3.1 Four states of a question

| State | When | Mark in the list |
|---|---|---|
| Right | The answer is fully right | Mint circle, navy ✓ |
| Wrong | Answered, and not fully right | Tangerine circle, white ✗ |
| Blank | Nothing chosen, **or a "Choose 2" with only one chosen** | White circle, 1.5 px `#7D8DA6` line, navy "–" |
| Flagged | Extra to the three above | Navy flag at the end of the row |

Right + wrong + blank is always 60. Use `isValidAnswer` for "blank", so the numbers match the mock's own grid. Blank counts as a lost mark.

### 3.2 Filters

- Four buttons: **All 60 · Wrong 10 · Blank 3 · Flagged 5**, then a menu with "All sections" and the exam's sections in the exam data's order.
- Both work together. A question can be in several filters: 14 and 52 are in Wrong and Flagged.
- *Default:* the counts follow the chosen section, so a button always says how many rows it opens.
- **On arrival:** Wrong. With nothing wrong but something blank: Blank. With neither: All.

### 3.3 Address

`?show=all|wrong|blank|flagged&section=setup&q=11`. Leave out a value that equals the arrival default.

- Changing a filter, or going Previous / Next, replaces the address (`history.replaceState`). It adds no Back steps.
- Opening a question from the phone list adds one step (`history.pushState`), so Back returns to the list.
- `q` outside the current filter (a shared or old link): switch to All and open it. An unknown value is ignored.

### 3.4 Previous and Next

They move inside the current filter. Between them, *new wording* except the first: "2 of 10 wrong", "1 of 3 blank", "4 of 5 flagged", "11 of 60". On the first and last question the button stays in place with `aria-disabled` and does nothing, as in the mock.

---

## 4. Data

### 4.1 What the server sends

```ts
type ReviewRow = {
  n: number;
  state: "right" | "wrong" | "blank";
  isFlagged: boolean;
  section: string;    // slug; names come once, with the page
  text: string;       // the question, cut by CSS
};

type ReviewQuestion = {
  n: number;
  question: MockQuestion;
  selected: string[];
  result: CheckResult;       // verdict, reasons, source, guide, and later the trap label
  practiseHref: string | null;   // wrong and blank only
  correctedOn: string | null;
};
```

Page A gets the 60 rows plus **one** full question: `q`, or the first of the filter. The browser asks for the others with `GET /api/mocks/{attempt}/review/{n}` and keeps them in memory.

- After a question shows, fetch the next one of the filter in the background.
- If two answers arrive in the wrong order, only the question now open may show.
- A question already opened never asks again, so it still shows offline.

### 4.2 The API route

| Case | Answer |
|---|---|
| Not logged in | 401 |
| Attempt unknown, someone else's, or `n` not 1 to 60 | 404, all alike |
| Mock not finished | 409, with no other content |
| Access ended | 403, with no question |
| Fine | 200, `Cache-Control: private, no-store` |

List every field that is sent. Never copy the bank item and delete from it.

### 4.3 Building a question

- `result = score(question, answerKey(item, served), { selected, dontKnow: isBlank })`, then for blank questions replace the verdict (section 5.4).
- Replace the placeholder guide link: title = topic or section name, address = the section's `guideHref`, plus `#topic-id` when there is a topic.
- Pass on any trap label and deciding words that screen 19 adds to `CheckResult`. The card shows them. Without them, nothing shows and no gap is left.

### 4.4 Topics

The mock bank has no topics, and a topic would tell a learner what a question tests. So keep the map on the server, in `topics.ts`, and never send it before the end. Use only ids that exist in `content/guide/`; a test checks this.

For the 13 lost questions of the sample learner:

| Question | Topic |
|---|---|
| 4, 19 | `controllers-and-routes` |
| 14 | `isml-templates` |
| 41 | `jobs-and-scheduled-scripts` |
| 52 | `models-and-decorators` |
| 59 | `code-versions` |
| 11, 30, 33, 38, 46, 49, 56 | None: the guide has no topic for these yet |

Fill in the other 47 the same way. If no topic clearly fits, use none. Don't add topics to the guide.

"Practise this topic" opens `practiceHref(exam, section)`, plus `&topic={id}`. Without a topic the button says "Practise this section" and opens the whole section. Screen 18 reads both values.

### 4.5 What to do next (report)

1. Count lost marks (wrong and blank) per topic.
2. Order: topics of a section under 60% first, then most marks lost, then the guide's order.
3. Take the first three.
4. *Default:* with fewer than three topics, fill up with sections, most lost marks without a topic first. The row then has the section's name and its guide page.

Sample: **Code versions** (Setup) · **Controllers and routes** (2 lost) · **ISML templates**.

### 4.6 Samples (development server only)

The names of screen 26 have totals but no answers behind them. Give each a stand-in attempt whose totals per section equal `findResult`'s. `sample-2` uses the lists in `SAMPLE`: wrong 4, 11, 14, 19, 30, 38, 41, 49, 52, 56; blank 33, 46, 59; flagged 7, 14, 23, 27, 52.

| Name in the address | Opens |
|---|---|
| `sample` submitted in screen 25 | The real path |
| `sample-1`, `sample-2`, `sample-3` | Mocks 1, 2 and 3 |
| `sample-perfect` | Nothing wrong |
| `sample-no-flags` | Empty filter |
| `sample-ended` | Access ended on 4 January 2028 |
| `sample-corrected` | Question 11 corrected on 20 January |
| `sample-failed` | A question that can't be loaded once |

Add the four new names so that the result page opens too, because "Back to result" leads there. In a production build all of them answer 404. Never add a sample to `src/data/corrections.ts`.

---

## 5. Layout

### 5.1 Look back, 1024 px and wider

Column 1200 px, 32 px side space, 44 px above, 40 px below.

| Part | Size |
|---|---|
| "← Back to result" | 16 px, weight 600, 44 px high target |
| `h1` "Mock 2: all 60 questions" | Display, 44 px; 18 px above, 26 px below |
| Filter buttons | 44 px high, 20 px side padding, round, 8 px apart. Off: white, 1.5 px border. On: navy, white text |
| Section menu | Right end of the same row. A native `<select>`, 44 px high, 12 px radius |
| Two columns, 28 px below | List 400 px, gap 24 px, question takes the rest (776 px at full width) |

The list is sticky under the menu and scrolls inside itself when it is taller than the screen. The open row is always scrolled into view inside the list, never by moving the page.

### 5.2 List row

Number (mono, 15 px, bold, two digits: "04") · mark 22 px · question on one line (16 px, weight 600) with the section under it (14 px, slate) · flag. At least 64 px high, 14 px by 20 px padding, 1 px line between rows. Open row: pale blue, 4 px navy bar on the left, `aria-current="true"`.

### 5.3 Question

`QuestionCard` with `context="check"`, `readOnly`, `title="Question 11 of 60"`, `pageArrowKeys`, `nextLabel=""` and `initial={{ phase: "done", selected, dontKnow, result }}`. Give it `key={n}`.

Don't use `context="mock"`: it hides the explanation. Don't pass `footer`: the card puts it above the explanation. Below the card, inside the same white panel (remove the card's own border and shadow from `look-back.css`):

1. "Practise this topic": white, 1.5 px navy line, 48 px high. Wrong and blank questions only.
2. A line, then **Previous** (white, navy line) · "2 of 10 wrong" · **Next** (mint). 52 px high.

### 5.4 The three kinds of question

| | Options | Verdict line |
|---|---|---|
| Wrong | "Your answer" with ✗, "Correct" with ✓ | "Not quite. The right answer is C." |
| Right | "Correct" with ✓ | "Correct." |
| **Blank** | Only the right one is marked. No option says "Your answer" | "You left this blank. The right answer is C." with the card's ⓘ icon |
| Blank, "Choose 2" with one chosen | As above | *New wording:* "You chose only 1 of 2, so this counts as blank. The right answers are A and D." |

For blank questions pass `dontKnow: true`, which gives the icon and marks no option as the learner's. A blank question shows every reason, like a wrong one.

### 5.5 Phone and tablet, under 1024 px

**List:** 16 px side space, `h1` 28 px, filters in one row (15 px, 6 px apart, equal height, wrapping at 320 px), section menu full width under them. Section names may wrap to two lines. A "›" at the end of each row.

**Question:** replaces the list. A bar at the top with "← All questions" (52 px, white, 1 px line), then the question without a card border, 20 px side space. The page title and filters are not shown.

- **Under 768 px:** a fixed white bar directly above the menu's tab bar: Previous (48 px) · "2 of 10 wrong" (15 px) · Next (48 px, mint). Leave enough space under the content. On screens lower than 480 px the bar is not fixed.
- **768 to 1023 px:** Previous and Next sit at the end of the question, as on desktop.

"← All questions" and Back both return to the list, at the same scroll place, with the focus on the row.

### 5.6 Gap report on screen

Column 880 px. On top: "← Back to result" and the mint button **"Print or save as PDF"** (52 px). Then one white card, padding 52 px by 56 px:

1. Mono, 14 px, slate: "Gap report · B2C Commerce Developer · Mock 2 · 16 January 2027"
2. `h1`, 40 px: "Not yet. Setup is under 60%."
3. 18 px: "47 of 60. 8 above the pass mark, 2 above the ready line."
4. **Sections** (`h2`, 24 px):

| Section | Right | Percent | Lost |
|---|---|---|---|
| Setup | 4 of 7 | **Under 60%** 57% | 3 marks lost |
| Application development | 26 of 32 | 81% | 6 marks lost |
| Data management using Business Manager | 11 of 14 | 79% | 3 marks lost |
| Work with a B2C site | 6 of 7 | 86% | 1 mark lost |

5. **What to do next:** number, topic (17 px) with its section under it, "Read the guide", "11 practice questions".
6. **The four rules:** rule, proof, status. Statuses as on the result page: met, "Not yet", or nothing after mock 1.

| Rule | Proof |
|---|---|
| Two mocks in a row at 45 or more | 46, then 47 |
| Both made of unseen questions | 0 repeated |
| No section under 60% over both mocks | Setup 8 of 14, 57%, needs 9 |
| Latest mock under 14 days old | 16 January |

7. Footer, 14 px: website address · the date the page is opened · "Not affiliated with Salesforce."

The order of the last three sections comes from `sectionStrength`. If it differs from the table, the function wins.

**Phone:** 16 px side space, card padding 24 px by 20 px, `h1` 28 px. Each row stacks: name on the first line, the numbers under it. The print button is full width under "Back to result". No sideways scrolling at 320 px.

### 5.7 Print

- `@media print` in `gap-report.css`. Hide the menu, the offline bar and both controls.
- Give the report its own named page, so no other page's print changes: `page: gap-report` and `@page gap-report { margin: 14mm }`. Don't set a paper size: A4, Letter and A5 all have to work.
- Black text, `#444` for secondary text, `#BBB` lines, no shadow, no backgrounds. Text at least 9 pt.
- "✓ Met" and "Not yet" as words. "Under 60%" in bold.
- "Read the guide" prints as "Guide: Setup", because a link is no use on paper.
- One A4 page with the sample. On A5 it may take two: no row or heading may be split (`break-inside: avoid`, `break-after: avoid`).
- The page title is "Gap report · B2C Commerce Developer · Mock 2", because browsers use it as the PDF's name. No score in it.

---

## 6. States

| State | Look back | Gap report |
|---|---|---|
| **Mock not finished** | Redirect to the mock. No data | The same |
| **Nothing wrong or blank** | "Nothing wrong in this mock." and the All list | "What to do next" is left out |
| **Empty filter** | "No flagged questions." with **"Show all"**, which clears both filters. Also "No wrong questions." and "No blank questions." With a section, *new wording:* "No wrong questions in Setup." | – |
| **Access ended** | Title and filters without the list, and "Your access ended on 4 January 2028." The server sends no rows | Stays open |
| **Corrected later** | On the question: "Corrected on 20 January. Your score was updated." and "See corrections" (`/corrections`) | Uses the updated score |
| **Offline** | The shared bar. Opened questions still show. Others: "Connect to open this question." and "Questions you already opened still show." It opens by itself when the connection is back | Already loaded, so it still prints |
| **Loading a question** | After 300 ms, pale shapes in the card's size. The title already shows the new number | – |
| **Question can't be loaded** | *New wording:* "We couldn't open this question." with "Try again" | – |
| **Result can't be read** | `NotLoaded` from screen 26 | The same |
| **Unknown attempt, or someone else's** | 404 | 404 |

"Your score was updated" may show only if the score did change.

---

## 7. Motion

CSS only, all off with reduced motion.

| What | Motion |
|---|---|
| Filter button, row hover | Background colour, 120 ms |
| Button press | Scale 0.98, 100 ms |
| New question on desktop | None. Set `motion="none"` on the card, or its panel opens again for every question |
| Phone: list to question | Fades in with 8 px from the right, 160 ms. Back: none |
| Gap report | None |

Keyboard moves never wait for motion.

---

## 8. Keyboard

| Key | Does |
|---|---|
| ← → | Previous / next question in the filter, one step per press. Ignore repeats while held |
| Tab | Back, filters, section menu, list, question, Practise, Previous, Next |
| Enter on a row | Opens it. On desktop the focus stays on the row; on phones it goes to the question |
| ↑ ↓ in the list | Browser scrolling only. No special keys |

- The card calls `preventDefault` on arrows, so **don't** skip events where `defaultPrevented` is true.
- Ignore ← → while the report dialog is open, while the section menu has the focus, while typing, with Ctrl, Alt or Cmd, and in the phone list.
- For "is a dialog open", check that it is visible, as `isDialogShown()` in `MockRunner.tsx` does. Next keeps the last pages in memory, and a dialog left open there blocked all keys once.
- Number keys, X, F and Enter do nothing in the card: it is read-only.

---

## 9. Accessibility and speed

- One `h1` per page. On page A the card's title is the `h2`. The phone question view keeps the `h1` as hidden text.
- Filters: a group named "Show", buttons with `aria-pressed`. The section menu has a label "Section".
- The list is an `<ol>` in a `nav` named "Questions". A row reads: "Question 11, wrong, flagged. A promotion is switched on… Data management using Business Manager".
- Going to another question announces once, politely: "Question 14 of 60, wrong." Check that the card's own live text doesn't say it twice.
- A changed filter announces "10 questions".
- Report tables are real tables with headings, hidden from view if the design doesn't show them.
- Contrast at least 4.5:1. Works at 200% zoom.
- The rows of 60 questions stay under 15 KB compressed. Layout shift under 0.1 when a question opens.

---

## 10. Links that don't work yet

| Link | Address | Screen | Today |
|---|---|---|---|
| "Practise this topic" | `/exams/{slug}/practice?section=…&topic=…` | 18 | Placeholder page |
| "Source: …" | From the question | – | "Not chosen yet (draft)" |

Guide links and `/corrections` work. The guide's text is still a draft.

---

## 11. Changes outside this screen

| File | Change |
|---|---|
| `src/mocks/mock-exam/results.ts` (screen 26, mine) | The four new sample names |
| `src/mocks/mock-exam/store.ts` (screen 25, mine) | Only if the reader needs a small export |

Nothing else. If something else is needed, stop and ask.

---

## 12. Tests

### 12.1 Unit: `tests/look-back.test.mjs`

Import `./helpers/resolve-ts.mjs` first. Needs Node 22.15 or newer.

- Sample learner: 47 right, 10 wrong, 3 blank, 5 flagged; 14 and 52 in two filters.
- A half-finished "Choose 2" is blank, with its own verdict. Blank questions always give the right answer and every reason.
- Every filter with every section: the counts equal the rows. Previous and Next stay inside the filter, and stop at both ends.
- Arrival filter: Wrong, Blank and All cases. Address: every value, an unknown value, `q` outside the filter.
- Every stand-in's totals per section equal the result page's.
- Every topic in `topics.ts` exists in the guide, in the right section.
- "What to do next": the sample's three rows; ties; fewer than three topics; nothing lost.
- Report: the sentence and rules equal `resultView`; rule 4 is a date for mocks 0, 1 and 13 days old; Agentforce Sales Consultant shows nothing from B2C.

### 12.2 Nothing leaks (required)

- Running mock, and mock with time up: both pages redirect, and the API answers 409. No response holds a section name, a reason or a right answer.
- **Gap report:** the HTML and the page data contain no question text, option, reason or `#B2C-` code from the bank. Check all 60 questions.
- Look back's first response holds answers for one question only.
- Another learner's attempt, an unknown one and `n` = 0, 61 or "x" give the same 404.
- Access ended: no question text in the page or the API.
- After `npm run build`, every sample name answers 404.

### 12.3 Browser: `tests/e2e/look-back.e2e.mjs`

Copy the pattern of `mock-start.e2e.mjs`, with its `until()` and `hearsClicks()` helpers.

- **The real path:** submit the sample, "See all 60 questions", then "Gap report". The numbers match the result page.
- Every state of section 6, with the exact wording.
- One arrow press moves one question, with the focus on the body, a row, an option and a button. It never changes an answer.
- Phone: open from the list, Back returns to the same row and scroll place. After three times Next, one Back still returns to the list.
- Offline: an opened question shows, another shows the message, and it opens by itself when the connection is back.
- A slow first answer never replaces a newer question.
- Print to PDF on A4, Letter and A5: one page on A4, no menu, no buttons, no split row, no question.
- 320, 375, 768, 1024 and 1440 px and 200% zoom: no sideways scrolling, no text under 13 px, targets at least 44 px, nothing under the fixed bars.
- An axe scan of every sample with no serious problems.

### 12.4 Acceptance checklist

- [ ] The 6 decisions and 13 image fixes of section 2 are built
- [ ] Every state has the exact wording
- [ ] The leak tests pass
- [ ] Numbers match `SIGNED-IN.md`, the result page and Home
- [ ] Keyboard only, and with reduced motion
- [ ] The report was really printed to PDF and looked at
- [ ] Nothing outside this screen changed except section 11
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build` pass
- [ ] The pull request has screenshots at 375, 768 and 1440 px, the PDF page, the links of section 10 and "Choices I made"

---

## 13. Build order

1. `review.ts`, `topics.ts`, stand-ins and the API route → unit and leak tests pass
2. Look back, phone first: list, filters, address → counts and Back work
3. Question view: wrong, right, blank, Previous / Next, keys → keyboard tests pass
4. Desktop layout → compare with the image
5. States, offline → each opens at its address
6. Gap report, then print → PDF on A4 and A5
7. Everything in section 12, and screens 25 and 26's own tests again

---

## 14. Open questions, choices and new wording

None of these stops the build. The default is built unless the lead says otherwise.

### 14.1 The lead's answers (30 December 2026)

| # | Question | Answer |
|---|---|---|
| 1 | The guide has no topic for 7 of the 13 lost questions, for example promotions. What does "Practise this topic" open there? | Practice for the whole section, and the button says "Practise this section" |
| 2 | Reports on mock questions are refused today, because the report server doesn't know these questions. After the mock is finished they could be accepted | A separate small pull request, which accepts them during the mock too. Unchanged here: the Report button is there, and the pull request says that it can't be sent yet |
| 3 | "ISML templates" as the third topic in the gap report | Fine |
| 4 | Access ended: "Proposal" in the screen's file | Not asked: built as written |

### 14.2 Choices I made

- Counts on the filter buttons follow the chosen section.
- Blank questions also get "Practise this topic" or "Practise this section".
- With nothing wrong but something blank, the page opens on Blank.
- The third topic in the report is "ISML templates", not "Jobs and scheduled scripts" as in the image.
- "Practise this topic" has its own row.
- On phones, Previous / Next sit above the menu's tab bar.
- Practice question counts are sample numbers until the practice bank exists.
- With nothing lost, the report has no "What to do next".

### 14.3 New wording to approve

- "You chose only 1 of 2, so this counts as blank."
- "We couldn't open this question."
- "No wrong questions in Setup."
- "1 of 3 blank", "4 of 5 flagged", "11 of 60"
