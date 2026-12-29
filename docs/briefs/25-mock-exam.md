# Build brief: screen 25, Taking the mock (for a coding agent)

Build the page where a learner takes a full timed mock.

**Source of truth:** `docs/screens/25-mock-exam.md`. **Visual reference:** the five approved images in `references/screens/`:

| File | Shows |
|---|---|
| `25-mock-exam-desktop.png` | Desktop, question 23 |
| `25-mock-exam-phone.png` | Phone, question 23 |
| `25-mock-exam-phone-grid.png` | Phone, question grid open |
| `25-mock-exam-finish.png` | Finish review |
| `25-mock-exam-states.png` | 5 minutes left, clock hidden, offline, time's up, other tab |

If documents disagree, this order wins: `docs/product-spec.md`, the screen's file, this brief, `docs/design-handover.md`, the images.

**Core rules**

1. The learner never loses an answer.
2. The server owns the end time, the answers and the score. The page only shows them.
3. Nothing that reveals a right answer, a topic or a section name reaches the browser before the mock is finished.
4. Calm above all.

When you are done, output an **Asset Request** (section 13). Do not generate images. Do not use stock images or external image URLs.

Labels used below: **To be confirmed** = a planned name or rule that may change. **New wording** = text that is not in the screen's file. Section 14 lists all of both.

---

## 1. Ground rules

### 1.1 Route and files

URL: `/exams/[exam]/mocks/[attempt]`. The existing route folder is named `[slug]`, so use that name.

| File | Holds |
|---|---|
| `src/app/exams/[slug]/mocks/[attempt]/page.tsx` | Metadata, exam check, `<MockRunner />` |
| `src/app/api/mocks/[attempt]/route.ts` | `GET` the attempt |
| `src/app/api/mocks/[attempt]/questions/route.ts` | `GET` a few questions |
| `src/app/api/mocks/[attempt]/progress/route.ts` | `PUT` answers and flags |
| `src/app/api/mocks/[attempt]/finish/route.ts` | `POST` finish |
| `src/app/api/mocks/route.ts` | `POST` a fresh sample attempt (development and tests only) |
| `src/mocks/mock-exam/bank.ts` | 60 sample questions **with** answers. `import "server-only"` |
| `src/mocks/mock-exam/store.ts` | Attempts in memory. `import "server-only"` |
| `src/mocks/mock-exam/logic.ts` | Pure server rules: what counts, scoring totals, what the browser may see |
| `src/components/mock-exam/` | Everything on screen, CSS prefix `mock-exam-` |
| `tests/mock-exam.test.mjs`, `tests/e2e/mock-exam.e2e.mjs` | Tests |

`src/components/mock/` and the `.mock-` CSS classes belong to the landing page. Don't touch or import them.

Before writing the page and the route handlers, read the matching guides in `node_modules/next/dist/docs/app/`. This project uses `cacheComponents`, and `[attempt]` is not known at build time. Follow `src/app/exams/[slug]/check/page.tsx` where it applies, and make sure `npm run build` passes. The page itself must not read the attempt: `MockRunner` loads it from the API.

Pass `MockRunner` only `{ slug, name }` of the exam. The full exam object contains the section names.

### 1.2 Limits

- Frontend and sample server only. No real login, database, email or payment.
- **Don't change** `src/components/question/`, `src/components/offline/`, `src/components/check/`, `src/components/report/`, `src/lib/`, `globals.css`, `layout.tsx`, `package.json` or another screen.
- The one shared file you may change is `src/config/storage.ts` (section 4.4).
- No new packages. No GSAP, Motion, Lenis, Three.js or `<Sky />`.
- No site header, footer or menu.

### 1.3 Never

Feedback on an answer · a pause button · encouragement messages · decoration · red · flashing · a ticking sound · a shortcut that submits · a section or topic name · a "Leave page?" browser prompt.

### 1.4 Tokens

| Name | Hex | Used here for |
|---|---|---|
| navy | `#032D60` | Bar, text, answered squares, current ring, outlined buttons, focus ring on light |
| cloud | `#F3F8FF` | Page background |
| white | `#FFFFFF` | Cards, bottom bar, sheet, notice pill, text and focus ring on navy |
| pale blue | `#E3EFFF` | Selected option, "Flagged" button fill |
| slate | `#4A5B78` | Legend, reference code, notice line |
| border | `#C9D3E0` | Card borders, sheet handle |
| input line | `#7D8DA6` | Outline of a blank square |
| mint | `#A6E9C5`, hover `#93DFB6` | "Next", "Submit my mock", "Use it here". Text is always navy |
| tangerine | `#FF6A3D` | The flag corner only |
| LCD | background `#B9C4A6`, rim `#A7B392`, digits `#1F2A14` | The clock |

Use the existing CSS variables from `globals.css` where they exist (mint is `--color-chartreuse`). Flat colour, no gradients.

Shadows: cards `0 1px 2px rgb(3 45 96 / .06), 0 8px 24px rgb(3 45 96 / .08)`. Dialog and sheet: reuse the values in `report.css`.

### 1.5 Fonts

`--font-display` Cabinet Grotesk Extrabold: titles. `--font-body` General Sans: everything else. `--font-mono` JetBrains Mono: grid numbers and the reference code. `--font-lcd` DSEG7: clock digits.

### 1.6 Reuse

| Need | Use |
|---|---|
| Question | `QuestionCard` with `context="mock"` |
| Report dialog | `<ReportHost />` once on the page, as `CheckRunner` does |
| Connection | `subscribe`, `getSnapshot`, `ONLINE`, `noteFailure`, `onReconnect`, `serverError` from `src/components/offline/connection.ts` |
| Offline icon | `CloudOffIcon` from `src/components/report/icons.tsx` |
| Is an answer complete? | `isValidAnswer`, `sameChoice` from `src/components/question/logic.ts` |
| Scoring | `score`, `AnswerKey` from `src/mocks/verdict.ts` |
| Option order | `seededRandom`, `answerSlots`, `arrangeOptions` from `src/mocks/check/logic.ts` |
| Question checks | `lint` from `src/mocks/check/questionLint.ts` |
| Signed-in learner | `requireAccount` for the page and `currentAccount` for the API, from `src/mocks/learner.ts` |
| Request size | `readBody` from `src/lib/request.ts` |
| Dialog and sheet | Base UI `Dialog` |
| Numbers | `PLAN.mockMinutes` (105) and `QUESTION_BANK.questionsPerMock` (60). Never type 60 or 105 into a component |

`src/components/check/CheckRunner.tsx` is the pattern for loading, focus after a move, the live message and the page title.

---

## 2. Fixes to the images

| # | In the image | Build it as |
|---|---|---|
| 1 | The finish dialog sits lower than the middle and is narrower than planned | 560 px wide, centred exactly, both ways, in the window |
| 2 | A solid triangle beside "23 of 60" | A thin chevron pointing up, 16 px, 1.75 px line |
| 3 | Phone grid squares are about 45 × 38 px | At least 44 px tall. The sheet scrolls on small phones |
| 4 | "9:41", signal, battery, and the line at the bottom | Don't build them. They belong to the phone. Do respect `env(safe-area-inset-bottom)` |
| 5 | The navy bar is about 114 px tall on desktop and 82 px on phone | A slim bar: 72 px on desktop, 56 px below 1024 px |
| 6 | "Hide clock" and "Show clock" have the same open eye | Open eye with "Hide clock", crossed-out eye with "Show clock" |
| 7 | The bars on the states sheet have rounded corners | Full width, square corners |
| 8 | Small capital labels such as "5 MINUTES LEFT" on the states sheet | Names for the reader. Don't build them |
| 9 | Uneven space above and below the grid in its card | 24 px padding on all sides. The grid starts at the top |
| 10 | The grid card is stretched to the question card's height | It keeps its own height |
| 11 | Colours are a few shades off, and flat areas look mottled | The exact tokens in 1.4, flat |
| 12 | Only the "Flagged" button is drawn | Also build "Flag" (off): white fill, 1 px `#C9D3E0` border, outlined flag icon. This is part of the shared card |
| 13 | No question is both blank and flagged | An outlined square with the orange corner |

These are missing from the images and are specified below: "30 minutes left.", notices on a phone, "Back online. All answers saved.", "Not sent yet…", "All 60 answered.", loading, load errors, and time ending while offline.

Everything else matches.

---

## 3. Data the browser may see

```ts
// src/components/mock-exam/types.ts
import type { QuestionPublic } from "@/components/question/types";

/** No section, topic, reason, source, guide link or right answer. */
export type MockQuestion = Omit<QuestionPublic, "section">;

export type MockStatus = "running" | "timeUp" | "finished";

export type MockSession = {
  id: string;
  exam: string;            // slug
  number: number;          // 2 → "Mock 2"
  status: MockStatus;
  /** Server clock when this was sent, and when the mock ends. Epoch ms. */
  now: number;
  endsAt: number;
  /** How many options each question needs: 1, or N for "Choose N". Its length is the question count. */
  needs: number[];
  /** Keyed by question number, from 1. */
  answers: Record<number, string[]>;
  flagged: number[];
  current: number;
  /** Only when finished. */
  resultUrl?: string;
};

/** One change to one question. `at` is the server-corrected time at which the learner made it. */
export type MockChange = { n: number; selected?: string[]; isFlagged?: boolean; at: number };
```

A question counts as **answered** when `isValidAnswer` is true: one option, or exactly N for "Choose N". One of two chosen is still **blank** in the grid and the review, so the learner is warned. The partial choice is still saved and shown.

A question can be answered and flagged, or blank and flagged. So **Answered + Blank = 60**, and Flagged is counted separately.

---

## 4. Sample mock server

### 4.1 Endpoints

Every response is JSON with `cache-control: no-store`. An attempt that doesn't exist, or belongs to another account, answers 404 with the same body in both cases. So does a request without a login. The page itself sends a signed-out visitor to the login and back.

| Request | Answer |
|---|---|
| `GET /api/mocks/[attempt]` | `MockSession` |
| `GET …/questions?from=23&count=5` | `{ questions: { n: number; question: MockQuestion }[] }`. `count` is at most 10 |
| `PUT …/progress` with `{ changes: MockChange[]; current: number }` | `{ now, endsAt, status }`. After finishing: 409 `{ resultUrl }` |
| `POST …/finish` with `{ changes, reason: "submit" \| "time" }` | `{ resultUrl }`. No score: screen 26 loads that |
| `POST /api/mocks` with optional `{ secondsLeft, blank, flagged }` | Replaces this account's sample attempt with a fresh one and answers `{ url }` |

- **`finish` is safe to repeat.** A second call returns the same `resultUrl` and changes nothing.
- **`reason: "time"` before the end** answers 409 `{ now, endsAt }`. The page corrects its clock, stays locked and asks again at the end.
- `resultUrl` is `/exams/{slug}/mocks/{attempt}/result`.
- Reject with 400: a question number outside the mock, unknown or repeated option ids, more options than allowed, an `at` that is not a number, more than 60 changes. Reject bodies over 32 KB with 413 and non-JSON with 415.
- If `at` is later than the server's clock, use the server's clock.
- If a stored change to the same field of that question has a later `at`, ignore the older one.
- Never log answers.

### 4.2 Time

- `endsAt = startedAt + PLAN.mockMinutes × 60 000 × (1 + extraTime / 100)`. `extraTime` is 0, 25 or 50 and comes from the account (23). The sample uses 0. **The +25% and +50% values are a proposal in screen 23.**
- When `endsAt` passes, `status` becomes `timeUp` on the next request. No timer is needed.
- Blank answers count as wrong.

**Which answers count** lives in one small function, so it is easy to change:

```ts
/** To be confirmed by the lead: answers given before the end count, even if they arrive after it. */
export const countsForScore = (change: MockChange, endsAt: number) => change.at <= endsAt;
```

A change made after the end never counts. Nothing is accepted once the mock is finished.

### 4.3 Sample attempt and questions

`/exams/b2c-commerce-developer/mocks/sample` opens the sample. Sign in first with `/dev/sign-in?next=/exams/b2c-commerce-developer/mocks/sample`. If this account has no sample attempt, `GET /api/mocks/sample` makes one. `sample` is only a short name: each attempt has its own id, returned as `session.id`. Use that id for later requests and for browser storage, so an old copy never mixes with a fresh sample. The sample exists only when `NODE_ENV` is not `production`: a production build has no way to sign in yet.

| Sample value | |
|---|---|
| Exam, mock | B2C Commerce Developer, Mock 2 |
| Clock | 21:40 left when made, then it runs |
| Question on screen | 23 |
| Flagged | 7, 14, 23, 27, 52 |
| Blank | 33, 46, 59 |
| Answered wrong | 4, 11, 14, 19, 30, 38, 41, 49, 52, 56 |
| Everything else | Answered right |
| Submitting as it is | **47 of 60** |

**Question 23** is `#B2C-0388`, with its options fixed in this order:

> Shoppers search for “sneakers”, but the products say “trainers”. What should a merchandiser add?
> A "A search synonym" (right, and the sample's selected answer) · B "A content slot" · C "A new cartridge" · D "A second site"

**Sections** (server only). These give the numbers in `SIGNED-IN.md`:

| Section | Questions | Right |
|---|---|---|
| Application development (32) | 1, 3, 4, 6, 8, 10, 12, 14, 15, 16, 19, 20, 22, 24, 26, 27, 29, 31, 33, 34, 36, 39, 40, 41, 43, 45, 48, 50, 52, 53, 55, 58 | 26 |
| Data management (14) | 7, 11, 13, 18, 23, 25, 32, 35, 38, 42, 47, 54, 56, 60 | 11 |
| Setup (7) | 5, 17, 30, 37, 46, 51, 59 | 4 |
| Work with a B2C site (7) | 2, 9, 21, 28, 44, 49, 57 | 6 |

**The other 59 questions**

- Write new, original ones. Never use a real, remembered or "dumped" exam question.
- Don't reuse any question from the free check, question 1 or the study guide.
- Mark each `draft: true`. A person must check them before launch.
- Give each one a right answer, a section and a reason for every option, because screen 27 needs them. Don't invent source links: use a clear draft marker, as `src/mocks/check/bank.ts` does.
- Include 4 to 6 "Choose two" questions.
- Use reference codes that appear nowhere else in the repo. Don't number them section by section, because the code would then hint at the section.

### 4.4 Browser storage

Add one line to `src/config/storage.ts` for each key. A test fails if you forget.

| Key | Holds | Removed |
|---|---|---|
| `rl:mock-exam:{attempt}` | Answers, flags, current question, unsent changes, clock hidden, notices already announced | When the server confirms the mock is finished |
| `rl:mock-exam-lock:{attempt}` | Which tab is in use | When the tab closes |

Don't store question text. If storage is blocked, keep everything in memory and keep saving to the server.

### 4.5 What must not leak

- Build `MockQuestion` by **listing the allowed fields**. Never copy the bank item and delete fields.
- **Option ids must not give the answer away.** Give each option a new id from its shown position (`o1`, `o2`, …) after shuffling, and translate back on the server. Never send the ids written in the bank.
- Option order stays the same for the whole attempt, also after a refresh.
- Spread right answers evenly across positions.
- Responses to a save must be the same for a right and a wrong answer.

---

## 5. Layout

Two layouts: **1024 px and wider**, and **below 1024 px**. Tablets use the phone layout.

### 5.1 Navy bar: `MockBar`

```tsx
type MockBarProps = {
  number: number;
  secondsLeft: number | null;      // null while loading
  isClockHidden: boolean;
  onToggleClock?: () => void;      // left out in "time's up" and "other tab"
  onFinish?: () => void;           // left out in the same two states
  notice: "30 minutes left." | "5 minutes left." | null;
};
```

Sticky at the top, full width, navy. Three columns, `1fr auto 1fr`, so the clock stays in the exact centre.

| Part | 1024 px and wider | Below 1024 px |
|---|---|---|
| Bar | 72 px tall, content 1120 px wide, at least 24 px side padding | 56 px tall, 20 px side padding |
| "Mock 2" | General Sans Semibold 20 px, white. This is the page's `h1` | 17 px |
| Clock tile | 152 × 48 px, 14 px radius, 3 px rim, digits 28 px | 116 × 40 px, 12 px radius, digits 22 px |
| Hide or show | Eye icon 20 px and the words, 15 px, white, 16 px right of the clock | Icon only, 44 × 44 px target |
| "Finish" | White outlined pill, 44 px tall, 1.5 px line, 20 px side padding | 36 px tall, 14 px side padding, 44 px touch target |

Below 360 px: 12 px side padding and simple space-between columns. Nothing may overlap at 320 px.

**The tile never changes width.** It must fit "157:30", the longest time with 50% extra.

### 5.2 Desktop content

- Content 1120 px wide, centred, 32 px below the bar.
- Two columns: question card 720 px, 24 px gap, grid card 376 px. Between 1024 and 1168 px the question card shrinks and the grid card stays 376 px.
- The grid card sticks 24 px below the bar while a long question scrolls.
- 32 px below the cards, centred, 13 px slate: "Independent. Not affiliated with Salesforce."

### 5.3 Question card

Minahil's shared `QuestionCard` draws this. **Don't restyle it from this page's CSS.** The images should match these values. If they don't, tell Minahil.

- White, 28 px radius, 1 px border, card shadow, 36 px padding (20 px on phones).
- Desktop row: "Question 23 of 60", then `#B2C-0388`, "Report" and "Flagged".
- Phone rows: title and "Flagged"; below them `#B2C-0388` and "Report" as a word.
- Title 26 px (22 px on phones). Question 20 px (18 px on phones). Options at least 56 px tall.
- Footer, desktop only: "Previous" (navy outline) on the left, "Next" (mint) on the right, 52 px pills.

### 5.4 Question grid: `MockGrid`

```tsx
type MockGridProps = {
  total: number;
  current: number;
  answered: ReadonlySet<number>;
  flagged: ReadonlySet<number>;
  onGo: (n: number) => void;
};
```

The desktop card and the phone sheet use the same component.

| | Desktop | Phone sheet |
|---|---|---|
| Columns | 6, squares 48 × 40 px, 8 px gaps | 6, equal widths, **44 px tall**, 8 px gaps. Below 360 px: 5 columns |
| Numbers | "01" to "60", JetBrains Mono 600, 15 px | 16 px |
| Corners | 12 px radius | 12 px radius |

| Square | Look |
|---|---|
| Answered | Navy fill, white number |
| Blank | White fill, 1.5 px `#7D8DA6` outline, navy number |
| Flagged | The same square with a 14 px orange triangle in the top right corner, on a filled **or** a blank square |
| Current | 3 px navy ring with a 3 px white gap around the square |
| Hover (mouse only) | Blank: pale blue fill. Answered: no colour change |

The current ring and the keyboard focus ring must look different when both are on one square. Draw focus as the usual 2 px navy outline, outside the current ring.

**Legend**, 16 px below the grid, 14 px slate, each with a 14 px sample square: "Answered 57", "Flagged 5", "Blank 3". The numbers have a fixed width, so the row doesn't move.

### 5.5 Phone and tablet

- One column, at most 720 px wide, 20 px side padding, 24 px below the bar.
- **Fixed bottom bar**, built by this page: white, 1 px top border, 12 px padding plus the safe area. Left "Previous", middle "23 of 60" with the chevron, right "Next". All 48 px tall.
- Below 360 px, side padding is 12 px and button padding is 16 px.
- Leave room under the content so the bar never covers the last option or the notice line.
- Render the desktop footer and the phone bar together and show one with CSS. Don't choose with JavaScript, or the page jumps on load.

**Grid sheet: `GridSheet`.** Base UI `Dialog` styled as a bottom sheet.

- White, 28 px top corners, handle 44 × 4 px in `#C9D3E0`, 20 px side padding. At most 560 px wide on tablets, centred.
- Title "Question 23 of 60" (Cabinet Grotesk 22 px) and an X button, 44 × 44 px, named "Close". The title names the dialog but is **not** a heading (`<Dialog.Title render={<p />}>`), because the card already has that heading.
- Height at most the window minus 68 px. The title stays. The grid and legend scroll. It opens with the current square in view.
- Backdrop `rgb(3 45 96 / .24)`. The navy bar stays visible and the clock keeps running.
- Choosing a square goes to that question and closes the sheet. X, Esc, the backdrop and swiping down also close it.
- For swiping, try `useSheetDrag` from `src/components/report/useSheet.ts`. If it doesn't work without changes, leave swiping out and report it.

### 5.6 Finish review: `FinishDialog`

```tsx
type FinishDialogProps = {
  isOpen: boolean;
  total: number;
  blank: number[];
  flagged: number[];
  sending: "idle" | "sending" | "retrying";
  onGo: (n: number) => void;
  onSubmit: () => void;
  onClose: () => void;
};
```

560 px wide (window minus 32 px on phones), 28 px radius, 32 px padding (24 px on phones), centred exactly. Backdrop `rgb(3 45 96 / .12)` on desktop, `.24` on phones. If the window is too short, the dialog scrolls inside.

From top to bottom:

1. Title, Cabinet Grotesk Extrabold 26 px (22 px on phones).
2. "Go to blank" and "Go to flagged": navy outlined pills, 48 px, side by side. Below 360 px they stack.
3. "Submit my mock": mint pill, 48 px, full width.
4. "Keep working": text button, 44 px, centred.

| Situation | Title | Buttons in row 2 |
|---|---|---|
| Blank and flagged | "You have 3 blank and 5 flagged questions." | Both |
| Only blank | "You have 3 blank questions." | "Go to blank" |
| Only flagged | "You have 5 flagged questions." | "Go to flagged" |
| Neither | "All 60 answered." | None |

Exactly one: "You have 1 blank question.", "You have 1 flagged question." With both, the last word follows the second number: "You have 3 blank and 1 flagged question."

"Go to blank" opens the **first** blank question (33). "Go to flagged" opens the **first** flagged one (7). Both close the dialog.

---

## 6. Behaviour

### 6.1 Opening the page

1. Claim the tab (6.8).
2. `GET` the attempt, then read this device's copy for `session.id`. For each question, the newer change wins. Send unsent changes.
3. Open the question the learner was on.
4. If the status is `finished`, replace the page with `resultUrl`. If it is `timeUp`, go to 6.7.

Refreshing or closing the page brings back the same question, answers, flags, clock and clock setting.

### 6.2 Loading questions

Load the current question with its neighbours first. After it shows, load the rest quietly, 10 at a time, nearest first. Keep them in memory only. This way the learner can really "keep going" when the connection drops.

### 6.3 Moving

- "Previous", "Next", the arrow keys and the grid all use one `go(n)` function.
- Give the card `key={question.id}` and `initial={{ selected }}`, so each question starts from its saved answer. Ruled-out options are forgotten on a move. This is accepted for now.
- After a move, focus the question text (`.qc-text`) and scroll to the top, as `CheckRunner` does.
- On question 1 "Previous" is off, and on question 60 "Next" is off: 40% look with `aria-disabled="true"`, still focusable. Pressing it does nothing.
- Moving adds nothing to the browser's history. The Back button leaves the mock and the clock keeps running.

### 6.4 Saving

- The choice shows at once. Write it to this device in the same moment, then to the server 400 ms after the last change.
- `QuestionCard` also calls `onChange` when it first appears. Compare with the saved answer (`sameChoice`) and ignore it if nothing changed.
- Send one request at a time. Put new changes in the next one.
- When the page is hidden, send what is left with `fetch(…, { keepalive: true })`.
- Offline: keep changes on the device and send them when `onReconnect` fires.
- If the server fails while online: try again after 5 s, 10 s, up to 60 s. After three failures, show the strip "Not sent yet. Your answers are safe. Trying again." until a save works.
- If a save answers 409 with a `resultUrl`, the mock was finished elsewhere. Open the result.

### 6.5 Clock

- Work out the difference between the server's clock and this device from `now`, allowing for half the request time. Correct it on every server response and when the page becomes visible again.
- Seconds left = `endsAt` minus the corrected time, rounded up, never under 0. Work it out again on each tick. Never count down a stored number.
- Show minutes and seconds with two digits each: "105:00", "21:40", "05:00", "00:09". No hours.
- "Hide clock" empties the tile, keeps its size and changes to "Show clock". The setting survives a refresh.
- **Notices** "30 minutes left." and "5 minutes left." show for one minute each: from 30:00 to 29:01, and from 5:00 to 4:01. They also show when the clock is hidden. Opening the page later than that shows nothing.
  - **Desktop:** a white pill, 32 px tall, navy 14 px semibold, 16 px left of the clock.
  - **Phones:** the notice takes the place of "Mock 2" for that minute, on two lines ("30 minutes" / "left."), 13 px semibold navy on a white shape with 12 px corners. Below 360 px: plain white 12 px text. Nothing moves and no question is covered. "Mock 2" stays available to screen readers.
- At 00:00, the digits show even if the clock was hidden.

### 6.6 Submitting

1. "Finish" opens the review. The clock keeps running.
2. "Submit my mock" sends unsent changes together with `finish`. While sending, the button has `aria-disabled` and `aria-busy`, and more presses do nothing.
3. Success: remove this device's copy and open the result with `router.replace`, so Back can't return to the finished mock.
4. Failure or offline: the dialog stays open and shows, under the submit button, "Not sent yet. Your answers are safe. Trying again." Keep trying (6.4).
5. "Keep working" stops the retries and returns to the mock. If the server had already received it, the next save gets a 409 and the result opens.

### 6.7 Time's up

At zero, in this order:

1. **Lock.** Close the review, the grid sheet and the report dialog. Remove the question card and grid from the page. From here no answer, flag or key changes anything. If the card is still on the page for a moment, it has `readOnly` on, which also stops the Flag button and F.
2. Show a centred white card, 460 px wide at most, 28 px radius, 32 px padding: "Time's up." (Cabinet Grotesk 28 px). The bar shows "00:00" and has no "Hide clock" or "Finish".
3. Send unsent changes with `finish` and `reason: "time"`.
4. When the server confirms, the second line shows "Your answers are in." (17 px slate). After 3 seconds, open the result.

**If it can't be sent** (offline or a server error), the second line says "Not sent yet. Your answers are safe. Trying again." Never say "Your answers are in." before the server confirms it. Keep the space for this line from the start, so the card doesn't jump.

### 6.8 Another tab

Only one tab runs a mock. The others show a centred card (same card as above): "This mock is open in another tab." (26 px) and a mint button "Use it here", 52 px. The bar shows "Mock 2" and the running clock only. The question is not shown.

"Use it here" claims the mock, loads the attempt again and continues. The first tab then shows the same card and stops saving.

`useTabClaim` in `src/components/check/` does exactly this, but its storage key and channel are fixed to the check. **Default:** write a small `useMockTab.ts` in this folder that works the same way with `rl:mock-exam-lock:{attempt}`. Don't change the shared hook without the lead's OK (section 14).

### 6.9 Offline strip

A navy strip under the bar, at least 40 px tall, with a thin slate line above it. White 15 px text, centred. It pushes the page down and never covers a question.

| When | Text |
|---|---|
| Offline | Cloud icon, "You're offline. Keep going, your answers are kept here." |
| Online again **and every change is saved** | Check icon, "Back online. All answers saved." for 4 seconds |
| Online, but saving failed three times | "Not sent yet. Your answers are safe. Trying again." |

The shared `OfflineBar` has different, fixed wording. **Default:** a small `MockStrip` in this folder that reads the same connection store. It must also call `watchQueue()` from `src/components/report/device.ts`, as `OfflineBar` does, or reports made offline would wait.

### 6.10 Every state

| State | What shows |
|---|---|
| Loading | Empty tile, "Mock 2" left out until known, and quiet grey shapes in place of the card and grid. No shimmer |
| Working | The page as designed |
| Clock hidden | Empty tile, "Show clock" |
| 30 or 5 minutes left | The notice beside the clock |
| Offline, back online, saving fails | The strip (6.9) |
| Offline and a question isn't loaded yet | In the card's place: "This question will open when you're back online." The other questions still work |
| A question fails to load online | "We couldn't load this question." and "Try again" |
| The attempt fails to load | "We couldn't open your mock." and "Try again" |
| No such attempt, or not this learner's | The site's 404 page |
| Report pressed | The report dialog. The clock keeps running |
| Finish review | Four versions (5.6), plus sending and "Not sent yet…" |
| Time's up | Sent, and not sent yet (6.7) |
| Open in another tab | 6.8 |
| Already finished | Goes straight to the result |

---

## 7. The question card (shared code)

**Don't edit `src/components/question/`.** Minahil is adding what this page needs in a separate pull request, branch `question-card-mock`. It was merged on 29 December 2026 (pull request #3), with the names below. The card shows its footer from 768 px, so the page hides it below 1024 px, where the bottom bar has the same buttons.

| Planned | Meaning |
|---|---|
| `title` | "Question 23 of 60". The card shows it as a real heading, so the page must not add a second one |
| `isFlagged` | Shows "Flag" or "Flagged" |
| `onFlagChange` | The learner pressed the button or F. With `readOnly` on, both do nothing |
| `footer` | "Previous" and "Next", on desktop only. Phones use the page's fixed bottom bar |
| `pageArrowKeys` | Off by default. The mock turns it on. It only stops the left and right arrows from moving between the options. The page does the rest (section 8) |
| `section` becomes optional | This page never has one |
| "Report" as a word on phones | No icon |

```tsx
<QuestionCard
  key={question.id}
  question={question}
  context="mock"
  title={`Question ${n} of ${total}`}
  isFlagged={isFlagged}
  onFlagChange={setFlag}
  footer={<MockNav … />}  // hidden with CSS below 1024 px
  pageArrowKeys
  initial={{ selected }}
  onChange={saveAnswer}
  onCheck={neverCalled}  // required today; the mock never checks
  onNext={goNext}        // required today; not used by the card in a mock
/>
```

Put this in one file, `MockQuestion.tsx`, so step 2 of the build changes only that file.

---

## 8. Keyboard

| Key | Does | Handled by |
|---|---|---|
| 1–6 | Choose an option | Card |
| F | Flag or unflag | Card |
| X | Rule out the focused option | Card |
| ← → | Previous or next question | Page |
| G | Desktop: focus the current square in the grid. Phone layout: open the sheet | Page |
| Esc | Close the sheet or the review. In the desktop grid: return to the question | Page |

- **No key can submit the mock.** There is no shortcut, and Enter does nothing on a question. The review opens with focus on "Keep working", so a stray Enter closes it. "Submit my mock" is still a normal button: a learner who only uses a keyboard can move to it and press it. Ignore a held-down key (`event.repeat`) on it.
- **The page ignores left, right and G** while any dialog is open (review, grid sheet or report, wherever the focus is), while the learner is typing, and after "Time's up". It also ignores them with Ctrl, Alt or Cmd held. A focused answer option doesn't count as typing.
- **Don't skip events where `event.defaultPrevented` is true.** For left and right, the card calls `preventDefault` but not `stopPropagation`, so the event still reaches the page already marked. Skipping it would make the arrows do nothing while an option has focus.
- **One press moves exactly one question.** Listen in one place only, and ignore repeats from a held-down arrow (`event.repeat`). An arrow press never changes an answer.
- **Inside the grid**, arrow keys move between squares, Home and End go to the first and last, and Enter or Space opens the question. The grid is one Tab stop. This is the only place on the page where left and right don't change the question. The page checks for it by where the focus is (inside the grid), not with `defaultPrevented`.
- Keys never wait for an animation.

---

## 9. Motion (CSS only)

| Element | Behaviour | Time |
|---|---|---|
| Option chosen or ruled out | As the shared card does it | As built |
| Question change | Instant | 0 |
| Grid square | Fill and outline colour change | 120 ms |
| Flag corner | Scales in from the top right corner | 120 ms |
| Current ring | Moves instantly | 0 |
| Buttons | Hover colour 120 ms, press to 0.98 | 100 ms |
| Clock digits, hide and show | Instant | 0 |
| Notice | Fades in and out | 150 ms |
| Offline strip | Height opens and closes | 180 ms |
| Finish review | Fades in, scales from 0.98. Closes with a fade | 160 / 140 ms |
| Grid sheet | Slides up, slides down | 200 / 160 ms |
| Time's up card | Fades in | 160 ms |

Easing `cubic-bezier(.2, 0, 0, 1)`. Animate only `transform` and `opacity`, except the colour changes and the strip. No shake, bounce, pulse or loop. **Reduced motion: every change is instant**, including the sheet and the strip.

---

## 10. Accessibility, metadata, speed

- One `h1`: "Mock 2". The card draws its own title as the only "Question 23 of 60" heading. The titles of the finish review, "Time's up." and the other-tab card are `h2`. The grid sheet's title is not a heading. Use `header`, `main` and `nav` (named "Questions" for the grid).
- **Clock:** `role="timer"` with `aria-live="off"` and a hidden text such as "21 minutes 40 seconds left". The digits are `aria-hidden`. When hidden: "Clock hidden".
- **Notices** are read once, politely, through one live region that is always on the page. Remember what was read, so a refresh doesn't repeat it.
- **After a move**, focus goes to the question and "Question 24 of 60" is read once.
- **Flagging with F** reads "Question 23 flagged" or "Question 23 not flagged".
- **Grid squares** are buttons named "Question 7, answered, flagged", "Question 33, blank" or "Question 33, blank, flagged". The current one has `aria-current="true"`.
- **Eye button on phones** is named "Hide clock" or "Show clock".
- **Offline strip** uses `role="status"`. **Time's up** takes focus and is read at once.
- **Dialogs** keep focus inside and return it to the button that opened them. After "Go to blank", "Go to flagged" or a square, focus goes to the question.
- Focus ring: 2 px navy on light, 2 px white on navy, 2 px offset. Touch targets at least 44 × 44 px. Desktop squares are 48 × 40 px, used with a mouse.
- Everything works at 200% zoom and 320 px wide, without sideways scrolling.
- Contrast: white on navy 13.56, navy on pale blue 11.66, navy on mint 9.74, LCD digits 8.22, slate on cloud 6.43, blank outline on white 3.37. The orange corner is 4.77 on navy but only 2.85 on white, so shape and the button's name carry the meaning too.
- Page title: "Question 23 of 60 · Mock 2 · Readyline". `robots: { index: false, follow: false }`.
- Layout shift under 0.1. A tap responds within 200 ms. No large images.
- The ticking clock must not re-render the question card or the grid.

---

## 11. Build order

**Step 1, now:** sample server, clock, grid, sheet, finish review, saving and all states. For the question, `MockQuestion.tsx` uses today's `QuestionCard` with `section=""`. Until step 2 there is no title, flag button or footer in the card, and with an option focused the left and right arrows also move between the options. Don't work around these. The arrow tests in 12.3 can pass only after step 2.

**Step 2, after Minahil's pull request is merged:** update from `main`, check the real prop names, connect them in `MockQuestion.tsx`, remove `section=""`, then test everything again. Open this screen's pull request after step 2.

Screen 26 doesn't exist yet, so opening the result shows the 404 page for now. Don't build a stand-in. Say so in the pull request.

---

## 12. Tests

**Node version:** `npm test` needs Node 22.15 or newer, because `tests/helpers/resolve-ts.mjs` uses `registerHooks`.

### 12.1 Unit: `tests/mock-exam.test.mjs`

To load server-only files, add this at the top of your own test file:

```js
import { registerHooks } from "node:module";
registerHooks({
  resolve: (name, context, next) =>
    name === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(name, context),
});
```

- Clock text: 6300 s → "105:00", 9450 → "157:30", 1300 → "21:40", 300 → "05:00", 9 → "00:09", 0 → "00:00".
- Notice: shown at 1800 and 1741 s, not at 1801 or 1740. The same at 300 and 241, not 301 or 240.
- Extra time of 0, 25 and 50 gives 105:00, 131:15 and 157:30.
- Counts: the sample gives 57, 5 and 3. A blank and flagged question counts in both. One of two chosen is blank.
- Review titles: every row in 5.6, and the versions with exactly one.
- The sample scores **47**, with 26, 11, 4 and 6 by section.
- Changes: `at` before, at and after the end; an older change doesn't replace a newer one; nothing is accepted after finishing; finishing twice changes nothing.
- Bank: 60 questions; sections 32, 14, 7 and 7; no reference code or near-copy shared with the check, question 1 or the guide; the `spread`, `longest`, `reasons` and `near-copies` rules of `lint` pass. Leave out its `source` rule while the questions are drafts.
- **Option ids:** the ids sent to the browser don't reveal the right answer. Across all 60 questions, always choosing the same id must not pass the mock.

### 12.2 Nothing leaks (required)

- **Unit:** each `MockQuestion` has only these fields: `id`, `ref`, `version`, `text`, `code`, `mode`, `choose`, `options`. Each option has only `id`, `text`, `isCode`.
- **Browser test:** record the page's HTML and every response while visiting all 60 questions, changing answers, flagging, opening the review and failing a submit. 
  - No API response has a field named `section`, `topic`, `correct`, `correctOptionIds`, `reason`, `reasons`, `guide`, `takeaway` or `score`, at any depth. `source` is allowed only inside `code`, where it is the code shown in the question.
  - Neither the HTML nor any API response contains "Application development", "Data management" or "B2C site" as a section name, or any reason text from the bank. "Setup" is a common word, so check it only as a whole field value.
- **After `npm run build`:** no file in `.next/static` contains the text of a mock question or a reason.

### 12.3 Browser: `tests/e2e/mock-exam.e2e.mjs`

Follow the existing scripts (`PLAYWRIGHT_ROOT`, `BASE_URL`). Make a fresh sample for each test with `POST /api/mocks`.

- Question 23 opens with A selected, 57, 5 and 3 in the legend, and the clock at 21:40 or just under.
- Choosing, flagging, "Previous", "Next" and the grid work with mouse, touch and keys. Previous is off on 1, Next is off on 60.
- **Arrows:** one press of → or ← moves exactly one question and never changes an answer, on the question it leaves or the one it opens. Test with the focus on the page, on a selected option, on an unselected option, on the question text and on a "Choose two" question. Compare the answers on the server before and after. A held-down arrow moves one question.
- Left, right and G do nothing while the review, the grid sheet or the report dialog is open, while typing in the report, and after "Time's up".
- After "Time's up", F changes no flag.
- The page has exactly one "Question 23 of 60" heading, also with the grid sheet open.
- Desktop shows the card's footer and no bottom bar. Phones show the bottom bar and no footer.
- Opening a question and leaving it without a change sends no answer.
- A refresh keeps the question, answers, flags, clock and hidden clock.
- Changing the device's clock by an hour doesn't change the time left after the next server response.
- Both notices show with the clock shown and hidden, and are read once.
- Offline: answer three questions, reconnect, see "Back online. All answers saved." only after the save, and find the answers on the server.
- Submit: works; fails and then works; "Keep working" stops the retries. No single key, and no held-down Enter, submits.
- "Go to blank" opens 33 and "Go to flagged" opens 7.
- Time's up with the review, the sheet and the report dialog open: all close, keys do nothing, and the result opens after confirmation.
- Time's up while offline: no "Your answers are in." until the server confirms.
- Two tabs: "Use it here" moves the mock, and the first tab stops saving.
- Another learner gets a 404. A signed-out visitor goes to the login and back.
- Sizes 320, 375, 768, 1024 and 1440 px, 200% zoom, reduced motion. No sideways scrolling, and the bottom bar covers nothing.
- The dialog's centre is within 1 px of the window's centre. Phone squares are at least 44 px tall.
- An axe scan with no serious problems: question, review, sheet, time's up, other tab.

### 12.4 Acceptance checklist

- [ ] Every state in 6.10 exists and uses the exact wording
- [ ] All 13 image fixes are built
- [ ] No answer is lost by a refresh, a closed page, a lost connection or a server error
- [ ] After time is up, nothing changes, including flags
- [ ] The leak tests pass
- [ ] The sample submits to 47 of 60
- [ ] The whole mock can be taken with only the keyboard
- [ ] Reduced motion makes every change instant
- [ ] No shared file changed except `src/config/storage.ts`
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build` pass
- [ ] Screenshots at 375, 768 and 1440 px are in the pull request, with "Choices I made" and anything unfinished

---

## 13. When you are done: output an Asset Request

- **A. Required assets:** expected to be none. Icons are existing ones or small inline SVGs. Say so, or explain what is missing.
- **B. Optional assets:** none. This page has no decoration.
- **C. Decisions to confirm:** section 14, updated with what you learned.

---

## 14. Open questions and new wording

### 14.1 Open questions

"Build for now" is the default, so none of these stops step 1.

| # | Question | Who | Build for now |
|---|---|---|---|
| 1 | Do answers given before the end count if they arrive after it? For how long? The time comes from the learner's device, so it could be faked | Lead | They count, with no limit |
| 2 | May `OfflineBar` accept other wording, or is a local strip fine? | Lead | Local `MockStrip` |
| 3 | May `useTabClaim` accept another key, or is a local copy fine? | Lead | Local `useMockTab` |
| 4 | Mock questions are not in the list the report feature checks, so a report about one would be refused as outdated. Adding them to the shared list would also let the public lookup (`/api/questions/lookup`) show an unseen question | Lead | The dialog opens. Leave the shared list alone and note that sending doesn't work yet |
| 5 | Some report reasons, such as "The marked answer is wrong", make no sense before the mock is finished. Hide them here? | Lead | Show the dialog as it is |
| 6 | Do the merged props match the planned names? | Checked on 29 December 2026 | Yes |
| 7 | Who checks the 59 sample questions before launch? | Lead | `draft: true` |
| 8 | Is extra time really 0, 25 or 50%? | Lead | As proposed in screen 23 |
| 9 | Another browser or device can open the same mock. The tab check doesn't cover that | Lead | The newest change to each question wins |
| 10 | "No key can submit": is it right that a keyboard user can move to "Submit my mock" and press it? Without this they could not submit at all | Lead | Yes |
| 11 | The orange corner on a blank square has a contrast of 2.85, just under the usual 3. Add a thin navy edge? | Lead | No edge |

### 14.2 Choices made in this brief

Small choices. List them in the pull request under "Choices I made".

- Notices stay for one minute. On phones they take the place of "Mock 2".
- "Go to blank" and "Go to flagged" open the first one.
- A "Choose two" question with one option chosen counts as blank.
- "Previous" is off on question 1 and "Next" is off on question 60.
- Tablets use the phone layout.
- "Time's up" stays for 3 seconds after the server confirms.
- Arrow keys move between squares while the grid has focus.
- A held-down arrow moves one question, not many.
- The Back button leaves the mock without asking, because nothing is lost.
- The clock shows "00:00" at the end even if it was hidden.

### 14.3 New wording

Visible text:

| Text | Where |
|---|---|
| "5 minutes left." | Second notice, from the file's pattern "30 minutes left." |
| "You have 3 blank questions." / "You have 5 flagged questions." and the versions for one | Finish review |
| "This question will open when you're back online." | Question not loaded yet |
| "We couldn't load this question." / "We couldn't open your mock." / "Try again" | Load errors |
| "Question 23 of 60 · Mock 2 · Readyline" | Browser tab |

The file's own words in new places:

| Text | Also used for |
|---|---|
| "Not sent yet. Your answers are safe. Trying again." | Time's up before the server confirms, and when background saving keeps failing |
| "Question 23 of 60" | Title of the phone grid sheet |

Only for screen readers: "21 minutes 40 seconds left" · "Clock hidden" · "Question 23 flagged" · "Question 23 not flagged" · "Question 7, answered, flagged" · "Question 33, blank" · "Close" · "Questions".

"Show clock" and "Independent. Not affiliated with Salesforce." are not new: the first is in the corrected file, and the second is in the approved images.
