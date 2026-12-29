# Build brief: screen 24, Mock list and start (for a coding agent)

Build the page that shows a learner's mocks, says exactly what is about to happen, and starts one on purpose.

**Source of truth:** `docs/screens/24-mock-start.md`. **Visual reference:** the approved images in `references/screens/`:

| File | Shows |
|---|---|
| `24-mock-start-desktop.png` | The page, desktop |
| `24-mock-start-dialog.png` | The start dialog |
| `24-mock-start-phone.png` | The page, phone, in two parts |
| `24-mock-start-states.png` | Mock running, offline, free account, none left |

If they disagree, this order wins: `docs/product-spec.md`, the screen's file, this brief, `docs/design-handover.md`, the images. Section 2 lists every known difference.

**Core rules**

1. Only "Start the clock" starts a mock, and only the server decides that it started.
2. Pressing twice, in two tabs or again after an error never starts two mocks.
3. No question, option, reason, code or answer from a mock ever reaches this page.
4. The ready rules, scores and names come from screen 26's code. Don't write them a second time.

**Labels:** *New wording* = text that is not in the screen's file. *Default* = my choice for an open question. Section 14 lists both.

---

## 1. Ground rules

### 1.1 Start from the right branch

This page needs the mock server of screen 25 and the rules of screen 26. On 29 December 2026, screen 25 was on `screen-25-mock-exam` and not in `main`, and screen 26 had a brief but no code.

Build order: 25, 26, 24. Create `screen-24-mock-start` from `main` once both are merged. If screen 26 isn't built yet, first build the three shared parts named in 1.5 in screen 26's folder, exactly as its brief describes them, and let screen 26 use them.

### 1.2 Route and files

URL: `/exams/[exam]/mocks`. The folder is named `[slug]`.

| File | Holds |
|---|---|
| `src/app/(app)/exams/[slug]/mocks/page.tsx` | Replaces the placeholder. Login check, 404, metadata, `<Suspense>` |
| `src/mocks/mock-exam/history.ts` | New. This learner's mocks for one exam. Used by screens 24 **and** 26. `import "server-only"` |
| `src/mocks/mock-exam/list.ts` | New. Everything this page needs, plus the named samples (4.5). `import "server-only"` |
| `src/mocks/mock-exam/store.ts` | Changed. `startMock`, `attemptsOf`, `startedAt`, `finishedAt` (4.3) |
| `src/app/api/mocks/route.ts` | Changed. Starts a real mock (4.4). The development sample keeps working |
| `src/components/mock-start/logic.ts` | Pure rules and wording. No server-only import, so `node:test` can load it |
| `src/components/mock-start/types.ts`, `exampleData.ts`, `*.tsx`, `mock-start.css` | Types, the example's numbers, everything on screen |
| `tests/mock-start.test.mjs`, `tests/e2e/mock-start.e2e.mjs` | Tests |

CSS prefix `mock-start-`, in `@layer components`. `.mock-` belongs to the landing page, `.mock-exam-` to screen 25 and `.mock-result-` to screen 26. Don't restyle them.

Before writing the page, read `preserving-ui-state.md` in `node_modules/next/dist/docs/app/guides/` and the docs on Cache Components, streaming and `useRouter`.

### 1.3 Limits

- The `(app)` layout adds the menu and the offline bar. Don't build, import or draw them.
- The page starts with its own `<main>`.
- **May change:** screens 25 and 26 and `src/mocks/mock-exam/`.
- **Don't change:** the question card, the menu, `src/lib/`, `src/config/`, `globals.css`, `package.json`, `src/mocks/auth.ts` or another person's screen. Section 11 lists what needs an OK first.
- No new packages. No GSAP, Motion, Three.js, `<Sky />` or large images. Nothing is kept in the browser's storage.

### 1.4 Never

A padlock · "Only 1 left!" · a countdown to buy · a price on this page · a retake of a finished mock · "you will pass" · red · scolding about rest or dates.

### 1.5 Reuse

| Need | Use |
|---|---|
| Login | `requireAccount`, `currentAccount` from `src/mocks/learner.ts` |
| Exam name, pass mark, ready line, Question 1 | `getExamPage(slug)` from `src/data/exams/pages.ts`: `shortName`, `passScore`, `readyScore`, `question1` |
| Texts of the four rules | **Screen 26**, `src/components/mock-result/logic.ts`. Export them as `ruleTexts(readyScore)` and use the same function in its rules card |
| Sentence and score line in the example | **Screen 26**, `resultView()` with the example's numbers (5.6) |
| Switch in the example | **Screen 26**, `ResultSwitch`. Draw it as one inline SVG with a `viewBox`, so it can be smaller here |
| Type of a finished mock | **Screen 26**, `FinishedMock` in `types.ts` |
| Number and length of mocks | `QUESTION_BANK.mocks`, `QUESTION_BANK.questionsPerMock`; `PLAN.mockMinutes`; `mockLengthMs()` from `src/mocks/mock-exam/logic.ts` |
| Clock text | `clockText`, `spokenClock` from `src/components/mock-exam/logic.ts` |
| Refund rule | `REFUNDS` in `src/config/refunds.ts` |
| Dates | `todayIn`, `daysBetween` from `src/components/plan/logic.ts` |
| Offline or not | `subscribe`, `getSnapshot`, `ONLINE`, `noteFailure` from `src/components/offline/connection.ts`, as `MockRunner.tsx` does |
| Request helpers | `jsonBody`, `reply`, `notFound`, `badRequest` from `src/mocks/mock-exam/http.ts` |
| Dialog | Base UI `Dialog`. `FinishDialog.tsx` and `.mock-exam-review` in screen 25 are the pattern. Copy the values, not the classes |
| LCD font, preloaded | `resultLcd` from `src/components/result/fonts.ts` |
| Icons | `InfoIcon`, `RuleOutIcon` from `src/components/question/icons.tsx`, `EyeIcon` from `src/components/mock-exam/icons.tsx` |

### 1.6 Tokens

The images use the exact token colours.

| Name | Hex | Used for |
|---|---|---|
| navy | `#032D60` | Text, the main card, focus ring on light |
| cloud | `#F3F8FF` | Page |
| white | `#FFFFFF` | Cards, text and focus ring on navy |
| pale blue | `#E3EFFF` | Pills, notices, second-line text on navy |
| slate | `#4A5B78` | Secondary text, bullets |
| border | `#C9D3E0` | Card borders |
| input line | `#7D8DA6` | Outline of blank squares |
| sky | `#0B5FD9` | Links, always underlined |
| mint | `#A6E9C5`, hover `#93DFB6` | The one main button. The CSS variable is `--color-chartreuse` |
| tangerine | `#FF6A3D` | Flag corners and the NOT YET lamp in the example. Never text |
| LCD | screen `#B9C4A6`, rim `#A7B392`, digits `#1F2A14` | Clock tiles |

White card: 1 px border, shadow `0 1px 2px rgb(3 45 96 / .06), 0 8px 24px rgb(3 45 96 / .08)`. Fonts: `--font-display` for headings, `--font-body` for the rest, `--font-mono` for scores and grid numbers, `--font-lcd` for clock digits only.

---

## 2. Fixes to the images

| # | In the image | Build it as |
|---|---|---|
| 1 | The page behind the dialog is too dark (navy at 40%) | The tint of screen 25's Finish dialog: `rgb(3 45 96 / .12)` from 1024 px, `rgb(3 45 96 / .24)` below |
| 2 | No "not affiliated" line | "Independent. Not affiliated with Salesforce." as the last line, in every state |
| 3 | "9:41", signal and battery | They belong to the phone. Don't build them |
| 4 | The example shows the "sneakers" question, which is question 23 of the real mock | The exam's free Question 1 from `exam.question1` (`#B2C-0142`): "A developer adds a new controller route. Where do they set the cartridge path so the route is found?" |
| 5 | The example's selected answer A was the right one | Select A here too, but a test must prove that it is **not** the right answer to Question 1. It isn't today ("dw.json"). A right one would give Question 1 away |
| 6 | The example's grid numbers are about 11 px | At least 13 px, like all text on this page |
| 7 | "Two mocks close together" and "Exam tomorrow" are missing | Section 6.4 describes both fully |
| 8 | "Not now" looks like an outlined button | It is a text button. The outline is its focus ring, because focus starts there |
| 9 | The file has one LCD line, `60 questions · 105:00`. The images put only `105:00` on the LCD | As in the images. The LCD font has no usable letters, so "60 questions" stands beside the tile |
| 10 | On desktop "None of these questions are in practice." comes before the LCD, on phones after it | One HTML order for both, the file's: title, date, clock line, "None of these…", button. On desktop the clock line is placed in the right column with CSS |
| 11 | The states sheet is 1312 px wide, so its cards are wider than the page allows | The page is 1120 px wide. Section 5.6 has the example's real sizes |
| 12 | The "running" and "none left" cards have a lot of empty space | It only fills the sheet. Cards are as tall as their content |
| 13 | "MOCK RUNNING", "OFFLINE", "FREE ACCOUNT", "NONE LEFT", "TOP OF PAGE", "REST OF PAGE" | Labels for the reader. Don't build them |
| 14 | Phone: uneven space between the sections | 40 px between all of them |
| 15 | The states show only their own card | Every state is a full page: title, card, the sections that apply (5.1) and the last line |
| 16 | "Mock 1", "46/60", "45", "60%", "14 days" | Right for the sample. All of them come from data or config |

All other wording, dates and scores in the images were checked against the files and are right.

---

## 3. The rules

All of this lives in `logic.ts` as pure functions.

### 3.1 Which card comes first

The first row that fits wins:

| # | When | Card |
|---|---|---|
| 1 | A mock was started and isn't finished, time left | Running (6.1) |
| 2 | A mock was started and isn't finished, no time left | Time's up (6.2) |
| 3 | The learner has no access to this exam | Free account (6.3) |
| 4 | Every mock was used | None left (6.6) |
| 5 | Anything else | Next mock (5.2) |

"Nothing else can be started" while a mock is open, also not for another exam. *Default: one open mock for each learner.* On another exam's page the running card names the exam (6.1).

### 3.2 Next, finished and later

- **Next mock** = the number of mocks started for this exam, plus 1.
- **Finished mocks:** newest first. The section is left out when there are none.
- **Later mocks:** every number after the next one, up to `QUESTION_BANK.mocks`. While a mock is open: every number after that one. Left out when there are none, and for a free account.
- There is no link to take a finished mock again.

### 3.3 Planned dates

Don't match them by mock number. The plan builder gives its mocks new numbers from 1 each time the plan is rebuilt. After mock 1 is finished, a rebuilt plan calls Saturday 16 January "mock 1".

1. Take the plan's mock dates from today on, in order.
2. If there are more dates than mocks left, keep the last ones.
3. Give them to the remaining mocks in order. A mock without a date has none.

Example: dates 10, 16 and 17 January, today 14 January, mocks 2 and 3 left: mock 2 gets the 16th, mock 3 the 17th. If mock 2 is finished early, mock 3 keeps the 17th.

| Situation | Next mock | Later mocks |
|---|---|---|
| A date | "Planned for Saturday 16 January" | "Mock 3 · planned for Sunday 17 January" |
| The date is today | "Planned for today" | – |
| No date, or no plan | The line is left out | "Mock 3 · no date yet" |

Dates look like "Saturday 16 January", without a comma. Add the year only when it isn't this year.

### 3.4 Score and ready line

| Score | Pill |
|---|---|
| Above `readyScore` | "Above the ready line" |
| Exactly `readyScore` | "On the ready line". *New wording:* 45 counts as good, but it isn't above 45 |
| Below | "Below the ready line" |

All three pills look the same. The words carry the meaning.

### 3.5 Does this start end the refund?

The line shows only when **all** of these are true. "Days" are calendar days in the learner's time zone.

- The learner paid for this exam.
- `daysBetween(paidOn, today) <= REFUNDS.windowDays`. Paid on 4 January: up to and including 18 January, as on screen 23.
- `started < REFUNDS.mockLimit` and `started + 1 >= REFUNDS.mockLimit`.

`started` counts every mock begun for this exam, finished or not. The word "second" comes from `started + 1`, not from the mock's number. Export it as `endsRefund(input)`, so screen 23 can use it later.

### 3.6 Time

The clock tile shows `clockText(mockLengthMs(extraTime) / 1000)`: "105:00". `extraTime` is 0 until screen 23 saves it in the account. With extra time the tile and the dialog's first line change ("131:15"), but the line under the title keeps the exam's own 105 minutes.

---

## 4. Server and data

### 4.1 The page

In `page.tsx`, in this order:

1. `export const instant = false`, then `const account = await requireAccount()`.
2. Unknown exam → `notFound()`.
3. Render `<main>` with the title, the line under it and the last line. Between them, `<Suspense fallback={<ListLoading />}>` around an async part that calls `getMockList(account, exam, sample)`.

Catch errors around `getMockList` only and show "Couldn't load" (6.8). Don't wrap `notFound()` or `redirect()` in that `try`.

Metadata: title "Full mocks | Readyline", `robots: { index: false }`.

Opening, refreshing or prefetching this page never creates, finishes or changes a mock.

### 4.2 What the page needs

```ts
export type MockListInput = {
  exam: { slug: string; name: string; readyScore: number };
  /** Calendar day in the learner's time zone, "2027-01-14". */
  today: string;
  examDate: string | null;
  /** null: a free account, or access that has ended. */
  access: { paidOn: string } | null;
  finished: Pick<FinishedMock, "attempt" | "number" | "right" | "total" | "finishedOn">[];
  /** Started and not finished, in any exam. secondsLeft 0: time's up. */
  open: { attempt: string; exam: { slug: string; name: string }; number: number; secondsLeft: number } | null;
  /** Mocks begun for this exam, finished or not. */
  started: number;
  /** The plan's mock dates, in order. */
  plannedDates: string[];
  lengthSeconds: number;
};
```

`listView(input: MockListInput): MockListView` returns the card, rows, pills, notice, dialog texts and links, all ready to print. Client components get only the parts they need. Never pass them an attempt, a question or the account.

Build every object field by field. Never spread a `MockAttempt`: it holds the 60 questions and the answers.

### 4.3 `store.ts` and `history.ts`

Add to `MockAttempt`: `startedAt: number` and `finishedAt?: number`. `finishAttempt` sets `finishedAt` to the earlier of now and `endsAt`. `newSample` sets `startedAt` to `endsAt - mockLengthMs()`. This also answers screen 26's section 11. `finishAttempt` scores with `mockItems(attempt.exam)`, not always the B2C set.

`newSample` replaces any mock 2 this account already has for that exam, not only the last sample. So a development sample counts as mock 2 here too, there is never a second mock 2, and the tests can make one with a few seconds left.

```ts
export type StartResult = { attempt: MockAttempt; isNew: boolean } | { refused: "changed" };

/** Starts mock `number`, or returns the one already running. One step without `await`, so two requests can't both start one. */
export function startMock(accountId: string, exam: string, number: number, next: number, extraTime?: ExtraTime): StartResult;

/** This account's attempts, newest first. One for each exam and number. */
export function attemptsOf(accountId: string): MockAttempt[];
```

`startMock`, in this order:

1. This exam and number is already running → return it, `isNew: false`.
2. Another mock is open, or `number` isn't `next`, or it is above `QUESTION_BANK.mocks` → `{ refused: "changed" }`.
3. Make the attempt: new id, `served = serve(mockItems(), id)`, `current: 1`, no answers, no flags, `startedAt = Date.now()`, `endsAt = startedAt + mockLengthMs(extraTime)`.

Write in a comment: with a database, a unique key on account, exam and number does this job, plus one open attempt for each account.

**Sample questions.** The bank holds only 60 draft questions, for B2C mock 2. Until more exist, every sample mock uses these 60 in a new order. Mark it as a stand-in in the code, and refuse to start when `hasSample()` is false (404, as the sample does today): draft questions must not ship. The bank is empty for Agentforce Sales Consultant, so refuse there too. Nobody has access to that exam in the sample data.

**`history.ts`** returns, for one account and exam: finished mocks as `FinishedMock[]`, the open one, and how many were started. Change screen 26's `results.ts` to take "previous", "newer" and "mocks left" from here instead of its own table, so both pages always agree.

### 4.4 `POST /api/mocks`

`{ exam, number }` starts a mock. A body without `exam` stays screen 25's development sample, unchanged, so its tests keep passing.

| Situation | Answer |
|---|---|
| Started | 201 `{ url }` |
| This mock is already running | 200 `{ url }`, the same url |
| Another mock is open, or this one was used, or the number isn't next | 409 `{ reason: "changed" }` |
| No access to this exam | 403 `{ reason: "access" }` |
| Signed out, unknown exam, or no questions to serve | 404, as the other mock routes |
| `number` isn't a whole number from 1, or `exam` isn't text | 400 |

`url` is `/exams/{exam}/mocks/{attempt.id}`. Check access on the server on every request, whatever the page showed. Send `number`, so a page left open since yesterday can never start mock 3 when it says "Start mock 2".

### 4.5 Sample data

No file stores yet who has paid. `list.ts` decides it, in one small function, `accessOf(account, exam)`:

- The sample learner has access to B2C Commerce Developer, paid on 4 January 2027. That is `SAMPLE_EMAIL`, or an address starting with `paid-`, so each browser test can have its own paid learner.
- Everyone else, and every other exam, is free. In a production build everyone is free.

**The sample learner's history:** mock 1 from the table in `SIGNED-IN.md`, finished on 10 January with 46. Its attempt id is `sample-1`, so "See result" opens screen 26's sample. Real attempts are added to it. Planned dates are 10, 16 and 17 January, exam on 24 January, time zone Asia/Karachi. Write them in `list.ts`: the plan made by `/dev/sign-in` changes once the real date passes 10 January 2027.

**The sample's today is always Thursday 14 January 2027.** Move real times by the same number of days: a mock finished on the real today shows as 14 January, one from yesterday as 13 January. Do this in `history.ts`, so screen 26 shows the same day. Clocks run in real time.

**Named samples** show the other states. `?sample=…` works only when `hasSample()` is true, and is ignored otherwise. They are for looking: starting a mock always uses the real path.

| `?sample=` | Today | Data | Shows |
|---|---|---|---|
| (none) | 14 Jan | Mock 1: 46 | The desktop image |
| `first` | 10 Jan | Nothing finished | "Mock 1", "Planned for today", no refund line |
| `close` | 10 Jan | Mock 1 finished today | Two mocks close together |
| `tomorrow` | 23 Jan | Mocks 1 and 2: 46, 47. No dates left | Exam tomorrow |
| `running` | 14 Jan | Mock 2 with 48:12 left. "Go back to it" opens `mocks/sample`, screen 25's own sample, which has 21:40 left | Running |
| `time-up` | 14 Jan | Mock 2, no time left. "See result" also opens `mocks/sample` | Time's up |
| `free` | 14 Jan | No access, nothing finished | Free account |
| `ended` | 14 Jan | No access, mock 1 finished | Free account with a finished mock |
| `used` | 18 Jan | 46, 47, 50 | None left |
| `below` | 14 Jan | Mock 1: 35 | "Below the ready line" |
| `on-line` | 14 Jan | Mock 1: 45 | "On the ready line" |
| `no-refund` | 19 Jan | Mock 1: 46 | Second mock, refund time over: no refund line |
| `no-plan` | 14 Jan | Mock 1: 46, no dates | No date line, "no date yet" |
| `loading` | 14 Jan | Answers after 5 seconds | Loading |
| `failed` | 14 Jan | Fails once for each account | Couldn't load |

Sign in first: `/dev/sign-in?next=/exams/b2c-commerce-developer/mocks?sample=free`. `/exams/agentforce-sales-consultant/mocks` shows the free page for the other exam.

---

## 5. Layout

Two layouts, as on screens 25 and 26: **1024 px and wider**, and **below 1024 px** in one column, at most 720 px wide. The same HTML for both.

### 5.1 Page

| Part | 1024 px and wider | Below 1024 px |
|---|---|---|
| Content | 1120 px wide, 24 px side space, 48 px above, 64 px below | 20 px side space, 32 px above, 40 px below |
| `h1` "Full mocks" | Cabinet Grotesk 56/60 px | 36/40 px |
| Line under it | 20 px slate, 12 px below the title | 18 px, line height 1.4, 8 px below |
| First card | 40 px below | 32 px below |
| Under the card | Two columns, 36 px below: left the rest, right 440 px, 40 px gap. Between 1024 and 1168 px: right 384 px, 32 px gap | One column, 40 px between sections |
| Left column | "Finished mocks", then 36 px lower "Later mocks" | The same order |
| Right column | "What makes you ready" | Last |
| Last line | 14 px slate, centred, 48 px above it | The same, 40 px above |

The line under the title: "{60} new questions, {105} minutes, like the real exam."

When the left column has nothing in it, "What makes you ready" uses the full width.

| State | Finished mocks | Later mocks | What makes you ready |
|---|---|---|---|
| Next, running, time's up | If any | If any | Yes |
| Free account | If any | No | Yes |
| None left | Yes | No | Yes |

### 5.2 Next mock card

Navy, 28 px radius, no border or shadow.

| Part | 1024 px and wider | Below 1024 px |
|---|---|---|
| Padding | 36 px | 24 px |
| `h2` "Mock 2" | Cabinet Grotesk 36/40 px, white | 28/32 px |
| "Planned for Saturday 16 January" | 18 px pale blue, 12 px below | 18 px, 8 px below |
| Clock line | Right column, centred in the card's height, 24 px between tile and text | 20 px below, 16 px between them |
| Clock tile | 279 × 108 px, 6 px rim, 14 px radius, digits 50 px | 169 × 72 px, 4 px rim, digits 38 px |
| "60 questions" | 22 px semibold white | 18 px |
| "None of these questions are in practice." | 16 px pale blue, 12 px below the date | 15 px, 20 px below the clock line |
| Notice, if any (6.4) | 20 px below | The same |
| "Start mock 2" | Mint pill, 56 px tall, 40 px side padding, 17 px semibold navy, 32 px above | Full width, 52 px tall, 28 px above |

Below 360 px, "60 questions" goes under the tile. The tile has a soft inner shadow at the top: `inset 0 2px 4px rgb(31 42 20 / .18)`.

### 5.3 Finished mocks

`h2` Cabinet Grotesk 28 px (22 px on phones), 16 px above the list. One white card for each mock, 20 px radius, 12 px apart.

- **1024 px and wider:** one line, at least 76 px tall, 24 px side padding, 24 px between columns: name and date (takes the free space), score, pill, link.
- **Below 1024 px:** 16 px padding. First line: name left, score right. Then the date. 20 px lower: pill left, link right.
- Name "Mock 1" 17 px semibold. Date "Sunday 10 January" 15 px slate. Score `46/60` JetBrains Mono 20 px. Pill 32 px tall, 15 px medium, pale blue. Link "See result" 16 px semibold sky.
- A long date wraps under itself. It never pushes the link out.

### 5.4 Later mocks

The same heading. White card, 20 px radius, at least 64 px tall, 24 px side padding (16 px on phones): "Mock 3 · planned for Sunday 17 January", 17 px medium navy. It is text, not a link.

### 5.5 What makes you ready

White card, 28 px radius, 24 px padding (on desktop 28 px top and bottom). `h2` Cabinet Grotesk 24 px (22 px on phones).

A list with 6 px slate dots, 16 px navy (17 px on phones), 12 px between lines. The four texts come from `ruleTexts()`: "Two mocks in a row at 45 or more" · "Both made of unseen questions" · "No section under 60% over both mocks" · "Latest mock under 14 days old".

Then "How we decide →", sky and underlined, to `/method#ready`.

### 5.6 Free account: the example

A white card, 28 px radius, 32 px padding. Below 1024 px there is no outer card: its parts stand straight on the page.

**Two example cards**, white, 20 px radius, 20 px padding (16 px on phones), 1 px border. Each starts with a pale blue "Example" pill, 32 px tall, 14 px semibold. From 1168 px they are side by side, equal, 24 px apart. Below that they are stacked.

**Example 1, the mock screen**

- Navy bar, 56 px tall, 12 px radius: "Mock 2" (16 px semibold), a clock tile with `21:40`, an eye with "Hide clock" (14 px; only the icon below 768 px), and "Finish" in a white outline.
- Below it two columns with a 1 px line between them: the question on the left, 176 px for the grid on the right.
- "Question 23 of 60" 16 px semibold, and a "Flagged" pill, 30 px tall, 13 px semibold.
- The text of `exam.question1`, 15 px medium. Then its four options: rows at least 44 px tall, 12 px radius, 8 px apart, with a letter circle, 14 px text and the rule-out icon. Option A is selected: pale blue, 2 px navy border, navy letter circle. Options marked `isCode` use the mono font.
- Grid: 6 columns of 26 × 26 px squares, 4 px apart, 13 px mono numbers from 01 to 60. Flagged 7, 14, 23, 27, 52. Blank 33, 46, 59. Ring around 23.
- Under it, on three lines, 13 px: "Answered 57", "Flagged 5", "Blank 3". Count them from the lists.
- Below 768 px leave out the grid and its line. On a phone the real mock shows the grid only when asked.

Write these numbers in `exampleData.ts`. **Never import `bank.ts` or `SAMPLE` for them:** that file holds the mock's questions and answers.

**Example 2, the result**

- `ResultSwitch`, 210 px wide, on NOT YET. At this size its labels are 13 px. Beside it the sentence in two parts: "Not yet." and "Setup is under 60%.", Cabinet Grotesk 24 px. Below 480 px the sentence goes under the switch.
- A 1 px line, then the LCD with `47/60`, 240 × 104 px, digits 48 px (200 × 86 and 40 px on phones).
- "8 above the pass mark, 2 above the ready line." 16 px slate.

Sentence and score line come from `resultView()` with the numbers of mocks 1 and 2 from `SIGNED-IN.md`. For Agentforce Sales Consultant use 52 of 60, with Predictive and generative AI at 4 of 8 in both mocks. That gives "Not yet. Predictive and generative AI is under 60%." and the same score line.

**Under the examples:** `h2` "Full mocks come with full access", Cabinet Grotesk 28 px (22 px on phones), and the mint button "See what you get", 56 px tall, on the right. On phones it is under the text, full width, 52 px.

The examples are pictures. Nothing in them can be pressed or focused (9). Leave out "Report", the question's code, "Previous", "Next" and "Practise Setup".

### 5.7 Start dialog

| Part | From 1024 px | Below 1024 px |
|---|---|---|
| Size | 560 px wide, centred, 32 px padding, 28 px radius | Window minus 32 px, at most 560 px. 24 px padding below 768 px |
| Title | Cabinet Grotesk 26 px | 22 px below 768 px |
| List | 16 px medium navy, 6 px slate dots, 12 px apart, 20 px below the title | The same |
| Refund line | Pale blue box, 12 px radius, 16 px padding, info icon 20 px, 15 px semibold navy, 24 px above | The same |
| Buttons | Right-aligned, 16 px gap, 24 px above, 48 px tall, 16 px semibold | The same. Below 360 px: full width, "Not now" above "Start the clock" |

Order in the HTML is always "Not now", then "Start the clock". Border, shadow and stacking as `.mock-exam-review`. If the window is too short, the dialog scrolls inside. No close cross: "Not now" does that job.

Exact wording:

> **Ready to start mock 2?**
> - 105 minutes. The clock keeps running if you close the page.
> - No answers or explanations until you finish.
> - You can flag questions and come back.
> - Lost connection? Your answers are kept on this device and sent when you're back.
>
> ⓘ This is your second mock. Once you start the clock, a refund isn't possible.
>
> Not now · **Start the clock**

---

## 6. States

### 6.1 Mock running

The navy card, with `h2` "Mock 2 is running. 48:12 left." (the second sentence on its own line) and the mint link "Go back to it" to `/exams/{exam}/mocks/{attempt}`. No clock tile and no start button.

- The time runs, once a second, worked out from `secondsLeft` and `performance.now()` since the page arrived. Use tabular numbers. Above an hour it shows minutes: "104:59".
- At 0 call `router.refresh()` once. The server then answers with 6.2.
- On another exam's page: "B2C Commerce Developer mock 2 is running. 48:12 left." *New wording.*

### 6.2 Time's up, not finished yet

This happens when the time ended while the mock was closed. `h2` "Time's up for mock 2." *New wording*, the line "Your answers are kept." *New wording*, and the mint link "See result" to `/exams/{exam}/mocks/{attempt}`.

It opens the **mock**, not the result: screen 25 sends the answers still on this device, finishes the mock and opens the result. This page must never finish it, or those answers would be lost.

### 6.3 Free account

The example (5.6) replaces the navy card. "See what you get" goes to `/checkout?exam={slug}`. If the learner has finished mocks from access that has ended, they stay in the list with their results.

### 6.4 Two mocks close together, and exam tomorrow

Both are a notice in the navy card, between "None of these questions are in practice." and the button. Everything else on the card stays, the button works as always, and the dialog doesn't repeat the notice.

**Look:** pale blue box, 12 px radius, 12 × 16 px padding, navy text 15 px medium, line height 1.45, info icon 20 px at the first line. From 1024 px it is at most 560 px wide and stays in the left column. On phones it has the full width. It never looks like an error: no orange, no warning icon.

| | Two mocks close together (*Proposal in the file*) | Exam tomorrow |
|---|---|---|
| Shows when | The latest finished mock of this exam was finished **today**, in the learner's time zone | `daysBetween(today, examDate)` is 1, and it is a real exam date, not the plan's target |
| Text | "You took mock 1 today. A gap of a day or more gives a fairer result." | "Your exam is tomorrow. Rest is worth more than a mock tonight." |
| Goes away | At midnight | On the exam day |
| Sample | `?sample=close` | `?sample=tomorrow` |

- "mock 1" is the number of the mock finished today.
- Only one notice shows. If both fit, "Exam tomorrow" wins.
- A mock taken yesterday gives no notice: the sample plan has mocks on Saturday and Sunday.
- They show only on the next mock card, never for a free account, a running mock or none left.

### 6.5 Offline

- "Start mock 2" gets `aria-disabled="true"` and 40% opacity, but stays focusable. Beside it: "Connect to start a mock." in 16 px semibold white, 20 px gap. On phones it is centred under the button, 12 px below. Pressing the button does nothing.
- If the connection drops while the dialog is open, "Start the clock" becomes disabled in the same way and the line "Connect to start a mock." shows above the buttons, in 15 px navy. "Not now" still works.
- When the connection is back, both return by themselves. The dialog never sends a press made while offline.
- The rest of the page stays readable. The shared bar says "You're offline", so don't say it again.

### 6.6 None left

White card, 28 px radius, 36 px padding (24 px on phones). `h2` "You've used all 3 mocks." Cabinet Grotesk 28 px (22 px), then "Keep practising your weak sections. We'll tell you here when a new one is ready." 17 px slate. The mint button "Choose practice" *New wording* on the right goes to `/exams/{slug}/practice`. On phones it is below, full width. The 3 is `QUESTION_BANK.mocks`. No date.

### 6.7 First mock

"Mock 1", with "Later mocks" for 2 and 3 and no "Finished mocks". No empty box and no "nothing here yet".

### 6.8 Loading and couldn't load

- **Loading:** the title and its line are there at once. Below them pale blue shapes with the size of the first card, one row and the ready card. No shimmer or spinner. Hidden text: "Loading your mocks".
- **Couldn't load:** a white card with `h2` "We couldn't load your mocks." and the mint button "Try again". *New wording.* The button calls `router.refresh()` in a transition. While it runs it has `aria-busy`, and more presses do nothing.

---

## 7. Starting a mock

1. "Start mock 2" opens the dialog. Nothing is sent.
2. "Start the clock" sends `POST /api/mocks` with `{ exam, number }`, with a 10 second limit.
3. Block a second press with a ref set in the same moment, not only with state. "Start the clock" gets `aria-busy` and 60% opacity, and its text stays. "Not now", Escape and a press outside do nothing while it is sending.
4. On 200 or 201: `router.push(url)` in a transition. The dialog stays busy until the mock opens, so the page doesn't flash back.
5. The clock already runs on the server at that point. Screen 25 reads it from there.

| Answer | What happens |
|---|---|
| No answer, too slow, or 5xx | The dialog stays open with "We couldn't open your mock. Try again." *New wording*, above the buttons. Call `noteFailure(error)`. Trying again is safe: the server returns the same mock |
| 409 or 403 | Close the dialog, `router.refresh()`, and show "This page was out of date. It's up to date now." *New wording* above the first card |
| 404 | Reload the page. If the login has ended, `requireAccount()` opens the login |

Never write "the clock hasn't started" after an error. The page can't know that.

**Coming back.** Next keeps a page you leave hidden in the document, with its state. So:

- Close the dialog and clear its error and busy state in a `useLayoutEffect` cleanup, as `preserving-ui-state.md` shows. Otherwise Back shows the open dialog again.
- Call `router.refresh()` when the page is shown again, and on `focus` and `pageshow`. A mock started or finished elsewhere then shows up. If the start dialog is open and its mock is no longer the next one, close it.

---

## 8. Motion

CSS only, 200 ms or less. Easing `cubic-bezier(.2, 0, 0, 1)`.

| Element | Behaviour | Time |
|---|---|---|
| Mint buttons and links | Hover `#93DFB6`; press `scale(.98)` | 120 / 100 ms |
| "Not now" | Hover underline | 0 |
| Links | Hover: underline 1 px → 2 px | 0 |
| Dialog tint | Fades in, fades out | 160 / 140 ms |
| Dialog | Opens from `scale(.98)` and transparent; fades out | 160 / 140 ms |
| Notices, errors, offline line, running time, loading to loaded | Instant | 0 |

Hover only inside `@media (hover: hover) and (pointer: fine)`. A disabled or busy button has no hover or press. Cards don't move: they aren't links. The running time doesn't blink or change colour.

**Reduced motion:** no animation and no transition anywhere, including the dialog.

---

## 9. Keyboard and accessibility

**Keyboard**

- Tab order on the page: main button or link, then each "See result", then "How we decide". The free page: "See what you get", any "See result", "How we decide".
- **Dialog:** focus starts on "Not now". Tab goes "Not now" → "Start the clock" and stays inside. Escape closes it, and focus returns to "Start mock 2". If that button is gone, focus goes to the `h1` (`tabIndex={-1}`).
- An Enter or Space still held from opening the dialog must press nothing in it. Ignore `event.repeat`, as `FinishDialog.tsx` does.
- No shortcuts of our own. No single key can start a mock from the page.

**Screen readers**

- One `<main>`, one `h1`, `h2` for each card. In the running card the heading holds the time. Finished mocks, later mocks and rules are lists.
- **Clock line:** the tile is `aria-hidden`. Hidden text: "60 questions, 105 minutes".
- **Running time:** `role="timer"`, `aria-live="off"`, with `spokenClock()` as hidden text. It is never read out by itself.
- **Score:** "46/60" is hidden from screen readers and reads "46 of 60".
- **Links:** "See result" gets the hidden words "for mock 1", after the visible text.
- **Dialog:** named by its title and described by the list and the refund line, so they are read before "Not now".
- **Errors, "Connect to start a mock." and "out of date":** in a `role="status"` area that is on the page from the start. `aria-describedby` connects the offline line to the button.
- **Examples:** the content is `inert` and `aria-hidden`. Each card has hidden text instead: "Example of the mock screen: a clock, question 23 of 60 with four options, and a grid of all 60 questions." and "Example of a result: 47 of 60. Not yet. Setup is under 60%." Build the second from the same data.

**Look and speed**

- Contrast: white on navy 13.56, pale blue on navy 11.66, navy on mint 9.74, navy on pale blue 11.66, slate on cloud 6.43, sky on white 5.75, LCD digits 8.22. The disabled button's text is only 2.77, which is allowed for a disabled button. That is why its reason stands beside it in white.
- Focus ring: 2 px with 2 px offset, navy on light and **white on the navy card**.
- Targets at least 44 px tall, including the links in rows.
- 200% zoom and 320 px wide work without sideways scrolling. In high-contrast mode cards, pills and squares keep an outline.
- Layout shift under 0.1, also from loading to loaded. No images. Client code only for the start button with its dialog, the running time, "Try again" and the refresh on return.

---

## 10. Links that don't work yet

Build them all with their final addresses and `prefetch={false}`. Don't hide, disable or label them.

| Link | Address | Screen | Today it opens |
|---|---|---|---|
| "See what you get" | `/checkout?exam={slug}` | 28 | 404 |
| "Choose practice" | `/exams/{slug}/practice` | 18 | A placeholder page |
| "See result" of a finished mock | `/exams/{slug}/mocks/{attempt}/result` | 26 | 404 until screen 26 is merged |
| "Go back to it", "Start the clock", "See result" after time's up | `/exams/{slug}/mocks/{attempt}` | 25 | 404 until screen 25 is merged |

"How we decide" works today: `/method#ready` is the section "When we say ready".

---

## 11. Shared code: ask first

None of these blocks the build. Each has a stand-in.

| # | File | Change | Until it is approved |
|---|---|---|---|
| 1 | `src/mocks/auth.ts` (lead) | Save access in the account: exam, day paid, day it ends. Screens 18, 22, 23, 28 and 30 need it too | `accessOf()` in `list.ts` (4.5) |
| 2 | `src/mocks/auth.ts` (lead), with screen 23 | Save extra time in the account: 0, 25 or 50 | 0 |
| 3 | `src/lib/planBuilder.ts` (lead) | Tell it how many mocks are finished. Today a rebuilt plan starts again at "mock 1", so the plan and home would name another mock than this page | Dates only, matched as in 3.3 |

No change is needed in the question card, the menu, `src/config/` or the exam data. No new line in `storage.ts` or `events.ts`.

**Changes in my own screens**, to list in the pull request: `store.ts` and `POST /api/mocks` (25); `ruleTexts()`, a scalable `ResultSwitch` and the shared `history.ts` (26). Run both screens' tests again.

---

## 12. Tests

### 12.1 Unit: `tests/mock-start.test.mjs`

Load `./helpers/resolve-ts.mjs` first, as `mock-exam.test.mjs` does.

- **Card (3.1):** every row, and which wins when several fit. A running mock without access still shows running.
- **Next, finished, later (3.2)** with 0, 1, 2 and 3 mocks started. Finished is newest first.
- **Dates (3.3):** the example; a plan rebuilt after mock 1; mock 2 taken early; one date for two mocks; none; a date today; a date in another year. The text has no comma.
- **Pill (3.4):** 44, 45 and 46. For Agentforce Sales Consultant 49, 50 and 51.
- **Refund (3.5):** first, second and third mock; day 14 shows it, day 15 doesn't; no access; a mock that was started but not finished counts. `REFUNDS.mockLimit` is 2, because the sentence says "second": a change must fail this test.
- **Notices (6.4):** mock finished today, yesterday, and at 23:30 in Karachi; exam in 0, 1 and 2 days; a target date; both at once.
- **`startMock`:** two calls give one attempt and the same id. Refused: a number that was used, one too high, one above the last, and any while another mock is open. A new attempt has question 1 open, no answers, no flags and exactly 105 minutes; 25% extra gives 131:15.
- **`finishedAt`** is never after `endsAt`. `newSample` still gives 21:40 and 47.
- **Screens 24 and 26 agree:** the same history gives the same finished mocks, previous mock and mocks left.
- **Rule texts** come from `ruleTexts()`. The texts are not written anywhere in `src/components/mock-start/`.
- **Example:** 57, 5 and 3 match the grid. For each exam, option A is not in the right answers of Question 1. The sentence and score line are those of 5.6.

### 12.2 Nothing leaks (required)

- For every state, the page's HTML and data contain none of the 60 question texts, their options, their reasons or their codes. Check against the whole bank, also with a mock running and one finished.
- The answer of `POST /api/mocks` holds only `url` or `reason`.
- The page's JavaScript doesn't contain the bank. `exampleData.ts` doesn't import it.
- Another learner's mocks never show. Signed out: the page goes to the login and back, and `POST` gives 404.
- A free learner who sends the request by hand gets 403, and no attempt exists afterwards.
- After `npm run build`, `?sample=` changes nothing and starting is refused.

### 12.3 Browser: `tests/e2e/mock-start.e2e.mjs`

Follow `mock-exam.e2e.mjs`. Sign in each test with its own `paid-…` address.

- **The real path:** open the page, start mock 2, land in screen 25 on question 1 with about 105:00. Go back: the dialog is closed and the card says "Mock 2 is running." with the time going down. "Go back to it" opens the same mock. Submit it: the list shows mock 2 as finished, and mock 3 is next.
- **Twice:** a double click, Enter twice, two tabs at once, and a first answer that is lost and tried again. Each gives one attempt.
- **Nothing starts** by loading, refreshing, prefetching, opening the dialog, "Not now", Escape or holding Enter on "Start mock 2".
- **A page left open:** mock 2 was finished in another tab. Pressing "Start the clock" starts nothing and shows the "out of date" line.
- Every named sample shows the texts of sections 5 and 6.
- **Offline:** before opening the dialog and while it is open. Nothing is sent, and it recovers by itself.
- Make a sample with `{ secondsLeft: 5 }`: the running time reaches 0 → "Time's up for mock 2.". "See result" sends answers that were only on the device.
- **Keyboard:** the orders in section 9, focus on "Not now", and focus back on the button.
- Sizes 320, 375, 768, 1024, 1168 and 1440 px, and 200% zoom: no sideways scrolling, no text under 13 px, nothing overlaps.
- Reduced motion: no animation runs. Layout shift from loading to loaded under 0.1.
- An axe scan of every named sample and the open dialog, with no serious problems.

### 12.4 Acceptance checklist

- [ ] All 16 fixes in section 2 are built
- [ ] Every state in section 6 has the exact wording
- [ ] One mock starts, whatever is pressed, and its clock starts only then
- [ ] The leak tests pass
- [ ] The refund line shows only when this start ends the refund
- [ ] Rules, scores and dates match screen 26 and `SIGNED-IN.md`
- [ ] The tests of screens 25 and 26 still pass
- [ ] No shared file changed
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build` pass
- [ ] The pull request has screenshots at 375, 768 and 1440 px, the links of section 10, and "Choices I made"

---

## 13. Build order

1. `types.ts`, `logic.ts` and unit tests → every row in section 3 passes.
2. `store.ts`, `history.ts`, `list.ts` and `POST /api/mocks` → start, refuse and leak tests pass, and so do the tests of screens 25 and 26.
3. The page with the next mock card and the lists, phone first → matches the images with the fixes.
4. The dialog and starting, including Back.
5. The other states, the example last.
6. Browser tests and the checklist.

No images or other assets are needed. All drawings are CSS or small inline SVGs.

---

## 14. Open questions and new wording

### 14.1 Open questions

None of these stops the build. "Build for now" is the default.

| # | Question | Who | Build for now |
|---|---|---|---|
| 1 | Where is it saved who has paid, and since when? | Lead | A stand-in for the sample learner (11, row 1) |
| 2 | May the plan builder learn which mocks are finished? Without it the plan and this page can name different mocks | Lead | Dates matched by order (3.3) |
| 3 | The refund page says a mock is started when its first question is opened. Here it counts from "Start the clock", a moment earlier | Lead | From "Start the clock" |
| 4 | May a learner have one mock open in each exam, or only one in total? | Lead | One in total |
| 5 | Is "Two mocks close together" wanted? The file calls it a proposal | Lead | Yes, only on the same day |
| 6 | What shows on the exam day itself, and after it? The file covers only the day before | Lead | The normal card, no notice |
| 7 | Is a score of exactly 45 "On the ready line"? | Lead | Yes |
| 8 | What does a learner see when access has ended? | Lead | The free page, and their finished mocks with results |
| 9 | How does checkout know which exam? | Me, in screen 28 | `/checkout?exam={slug}` |
| 10 | How do we say it with extra time? | Lead | "131:15 with your extra time. The clock keeps running if you close the page." |
| 11 | Only one set of 60 sample questions exists. Who writes mocks 1 and 3, and the ones for Agentforce Sales Consultant? | Lead | The same 60 in a new order, in development only |
| 12 | Question 1 of Agentforce Sales Consultant is still a draft. It also shows in the example | Lead | Show it, as on the exam page |
| 13 | Should "We'll tell you here when a new one is ready" also be an email? | Lead | No, only this page |

### 14.2 Choices made in this brief

List them in the pull request under "Choices I made".

- "60 questions" stands beside the LCD, not on it.
- The notices are in the navy card, not in the dialog.
- After the time ended, "See result" goes through the mock first, so no answer is lost.
- The example leaves out "Report", the question's code, "Previous", "Next" and the result's main button, so the page has one mint button.
- On phones the example leaves out the grid.
- "What makes you ready" also shows for a free account, because it explains the example.
- Tablets use the phone layout.
- No retake of a finished mock at all. The file only forbids one that counts towards "ready".

### 14.3 New wording

| Text | Where |
|---|---|
| "Planned for today" · "Mock 3 · no date yet" | Dates |
| "On the ready line" | Pill |
| "B2C Commerce Developer mock 2 is running. 48:12 left." | Running, on another exam's page |
| "Time's up for mock 2." · "Your answers are kept." | 6.2 |
| "Choose practice" | None left |
| "We couldn't load your mocks." · "Try again" | 6.8 |
| "We couldn't open your mock. Try again." | Dialog |
| "This page was out of date. It's up to date now." | After a refused start |
| "131:15 with your extra time. The clock keeps running if you close the page." | Dialog, with extra time |
| "Full mocks \| Readyline" | Browser tab |

"How we decide →" is used on the exam page, and "Independent. Not affiliated with Salesforce." on other pages.

Only for screen readers: "60 questions, 105 minutes" · "46 of 60" · "for mock 1" · "Loading your mocks" · the two example descriptions in section 9.
