# Build brief: screen 29, Exam day and after (for a coding agent)

**Source of truth:** `docs/screens/29-exam-day.md`. **Visual reference:** `references/screens/29-before-desktop.png`, `29-before-phone.png`, `29-after-desktop.png`, `29-passed.png`, `29-not-this-time.png`, `29-states.png`. If they disagree: `docs/product-spec.md`, the lead's answers (section 2), the screen's file, this brief, the images.

## 1. Core rules

1. One page, two faces: before the exam date and after it. The learner's own calendar day decides, never a button.
2. Never: something that looks like a certificate or badge, a forced review, asking for a screenshot of the result, asking what questions were on the exam.
3. Every question after the exam is optional. The consent box is not ticked. Section results are never invented: the boxes start empty.
4. ID, rules and fees are never written here. The page links to the official one.
5. "Am I ready?" comes from `readyAnswer()`, section scores from `strength.ts`, the last days from the plan, exam facts and links from the exam's data.

## 2. The lead's answers

| Subject | Build |
|---|---|
| Booking link | `bookingUrl` in the exam data |
| Fri 22 and Sat 23 Jan | Reviews only, read from the plan |
| % boxes per section | Optional. Some may stay empty |
| "Couldn't save" | The round "!" icon, not the triangle in the image |
| "I passed" | Each choice saves at once and shows "Saved". There is no Save button |
| "Make the best of the days left" | Practice for the weakest section |

## 3. Which face

| When | Face |
|---|---|
| No plan yet | "When is your exam?" with "Set up your plan" (`/start`). *New wording* |
| No exam date | The date question |
| Before the date, 14 days or fewer to go, not ready | "You're not at the ready line yet." |
| Before the date, otherwise | "Your exam is in 7 days." |
| On the date | "Today. You've done the work." and three tips. Nothing else |
| After the date, no answer | "How did it go?" |
| After the date, answered | "Your answer: …" with "Change", then that answer's part |

14 days is `mockWindowDays` in `planConfig.ts`: the days in which the mocks are planned.

## 4. Files

| File | Holds |
|---|---|
| `src/app/(app)/exams/[slug]/exam-day/page.tsx` | The page. `requireAccount()`, menu from the layout |
| `src/components/exam-day/` | Pure `logic.ts` and `types.ts`, the faces, `exam-day.css` |
| `src/mocks/exam-day/answers.ts` | Saved answers. Server only, no imports from home |
| `src/mocks/exam-day/facts.ts` | What the page knows, saving, moving the date, the samples |
| `src/app/api/exam-day/[exam]/route.ts` | PUT: the whole answer. The latest one wins |
| `src/app/api/exam-day/[exam]/date/route.ts` | PUT: a new exam date, or none. The plan is rebuilt from today |
| `src/mocks/home.ts`, `home-screen/logic.ts` | Small change: an answered question isn't asked on home again |

Reuse: `DateQuestion` (plan set-up), `practiceHref` and `DayWatch` (home), `connection.ts` (offline), `saveAccountPlan` and `newPlan`, `boughtAccess`, `mockHistory`.

## 5. Before

1120 px wide. From 1024 px two columns, `1fr 460px`, 24 px apart; below that, one column of at most 640 px. Cards: radius 28 px, padding 36 px (24 on phones), headings 26 px (24).

1. **Head:** exam name (mono capitals), title 52 px (36), date 20 px (18)
2. **Book it:** three numbered steps, mint button "Book on the official site" with an icon, "Opens a new tab."
3. **The exam in short:** questions, extra ones, minutes, pass mark. A fact that isn't confirmed is left out. "Checked on 12 December 2026", "ID, rules and fees can change.", "See the official page"
4. **The last days:** the last three days before the exam and the exam itself, from today on. A rest day says "A rest day."
5. **In the exam:** three tips with plain dots, not ticks

**Not ready:** a card with "Move my date" (mint) and "Make the best of the days left". The first opens the date question in the same card. Then the other cards without "Book it".

## 6. After

720 px wide, one column. Choices are 64 px high.

- Pressing a choice marks it and saves it. The page moves on only when it is saved. If saving fails, the choice stays marked, with "Couldn't save. Try again."
- Home links here with `?answer=passed`, `not-this-time` or `not-yet`: the page saves that answer once and removes it from the address. It never replaces a saved answer.
- **Passed:** two optional questions, each saved at once
- **Not this time:** the mint button opens practice for the weakest section. That is the lowest one filled in from the result sheet; without any, the lowest over the last two mocks; without a mock, the one the free check put first. "Your access stays open until …" only while the learner has access
- **Not taken yet:** the date question. Saving it moves the plan, and the page turns back to its first face
- "Change" shows the three choices again. Choosing another answer drops the optional ones that belonged to the first

## 7. Look and accessibility

App tokens; classes start with `exam-day-`, in `@layer components`. CSS motion of 160 ms or less, none with reduced motion. One mint button in each view. Text at least 13 px, targets at least 44 px. One `h1`. Choices are real buttons, radios and a checkbox. Saving, saved and errors are announced. When the page changes its face, the focus goes to the new title.

## 8. Development samples

`?sample=` `before` (what the sample learner sees without one: 17 January 2027, after mock 3), `not-ready` (16 January, after mock 2), `today`, `after`, `passed`, `not-this-time`, `not-yet`, `no-date`, `no-plan`, `fails` (the first save fails). Each keeps its own answers until the server restarts. None exists in a production build.

## 9. Tests

Unit: every face and its limits, day words, facts, weakest section, percentages, what the server accepts, another learner's answers, home after an answer, no samples in production. Browser: every state, home to here, failed and offline saving, two quick answers, keyboard only, focus, 320 to 1440 px, 200% zoom, reduced motion, axe.
