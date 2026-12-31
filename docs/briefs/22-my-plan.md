# Build brief: screen 22, My plan (for a coding agent)

**Source of truth:** `docs/screens/22-my-plan.md`. **Visual reference:** `references/screens/22-my-plan-desktop.png`, `22-my-plan-phone.png`, `22-change-dialog.png`, `22-states.png`. If they disagree: the lead's messages, `docs/product-spec.md`, the screen's file, this brief, the images.

## 1. Core rules

1. One builder. `src/lib/planBuilder.ts` makes every plan. This page only follows it: what is ticked, what was missed, where missed work goes.
2. Reuse the preview's summary card, week cards and time check, and the "Change" dialogs of Account (23).
3. The exam date never moves by itself.
4. Never: red missed days, streaks, "You're falling behind."
5. Numbers come from the builder and `src/config/`. If an image shows another number, the builder wins.

## 2. Page

`/exams/[exam]/my-plan`, 1120 px wide, inside the signed-in layout.

| Part | What it shows |
|---|---|
| Summary card | "10 days to go. Setup is next." The next open task gives the section. Exam date, hours a week, mocks left |
| This week | The next 7 days from today, one card each. In the last week: every day up to the exam, titled "Until your exam". A row on wide screens, two rows when larger text leaves too little room, a strip that scrolls sideways below 1024 px |
| Later weeks | One line for each week. It opens to show the days |
| Done | Past days, newest first, closed |
| Change my plan | Exam date and study days, each with "Change" |

## 3. Tasks and ticks

- The words of a task link to its place, with the section and size chosen (`taskView()` from home).
- Reading has a checkbox. Reviews, practice and mocks have a round mark that fills itself. Under the cards: "Reviews, practice and mocks tick themselves. Tick reading when you finish it."
- A tick shows at once and is saved behind the page. Offline it is kept on the device (`rl:plan-ticks:{exam}`) and sent later. If it can't be saved, the box returns to what it was, with "Couldn't save. Try again."
- A mock is ticked when it is finished. Practice and reviews are ticked through `tickTask()` in `src/mocks/my-plan/progress.ts` once screens 19 and 21 call it.

## 4. Missed work

1. Each open task of a past day goes to the first day from today with free time for it. Time that only holds spare reviews is free.
2. Nothing new goes into the last two days or beside a mock.
3. A missed mock goes to the first day with 105 minutes. What that day held moves on by rule 1.
4. Reviews join the reviews of the next study day.
5. What finds no place opens the time check: move the date, or the best plan that fits.
6. One line says it: "We moved Thursday's work to Saturday." It can be closed.

**Done** then says "Moved to Saturday" for that day. Other rows: "Rest", "2 tasks", "Mock 1 · 46 of 60", "Nothing ticked", and "Back in your plan" when the plan was built again since.

## 5. Building the plan again

A new date, new study days or "focus on the biggest sections" build the plan again from today. Today's work stays as it is. Topics already read don't come back, questions already practised count against the bank, and time already studied counts in the time check. Past days stay under Done.

"Add my exam date" opens the date dialog without the tick on "No date yet", so a date can be typed at once.

## 6. States

On a development server, `/exams/b2c-commerce-developer/my-plan?sample=<name>`:

| Sample | State |
|---|---|
| (none) | Thu 14 January |
| `missed` | Fri 8 January, Thursday's work moved to Saturday |
| `no-date` | "Working towards …" with "Add my exam date" |
| `free` | 10 questions a day, reading, reviews, no mocks. Below: "With full access: every practice question and 3 mocks." **Proposal** |
| `last-days` | "2 days to go. Nothing new now." |
| `exam-day` | "Your exam is today." |
| `passed` | "How did it go?" linking to exam day (29) |
| `no-plan` | "Two questions and you have a plan." linking to plan setup |
| `tight` | The time check |
| `late` | Mocks that no longer fit |
| `fails` | The first save fails, the next one works |

## 7. Phone, keyboard, accessibility, motion

- 320 px wide without sideways scrolling of the page. Everything to press is 44 px or more. Works with "Larger" text.
- Day cards can be reached with Tab, and each one says its day and tasks. Later weeks and Done open with Enter and Space. The tick has the task's name.
- A done task is never shown by colour alone.
- CSS only, 200 ms or less, off with reduced motion and with "Less movement".

## 8. What differs from the images

| Image | Build |
|---|---|
| The file's example without an exam date: "Working towards 14 February." | 25 February: six weeks from the sample day (`targetWeeksNoDate`), like the plan preview |
| "24 JAN" and "6 H 45" drawn with seven segments, so the N is hard to read and 45 has no unit | "24 Jan" and "6 h 45 min": digits on the LCD, units in JetBrains Mono like the day cards. The plan preview (screen 8) shows them the same way |
| Tasks of Fri 15 to Thu 21 January | Whatever the builder makes |
| Offline bar with its own words | The shared bar stays as it is. The line under the cards says "Your ticks are kept and sent when you're back." |
| "Done" row counts | Counted from the sample learner's earlier plan |

## 9. Tests

`tests/my-plan.test.mjs` (rules, words, rebuilding, access) and `tests/e2e/my-plan.e2e.mjs` (states, ticks, offline, dialogs, keyboard, axe, 320 to 1440 px, larger text).
