# 22. My plan

**Job:** show the whole road to the exam, day by day, and rebuild it when life changes.

**URL:** `/exams/[exam]/my-plan` · **Who:** Minahil
**Arrives from:** the menu, home (30).
**Builds on:** plan preview (8). Reuse its summary card, week cards and builder. This is the saved version: nothing is summarised, and tasks can be ticked.

## Layout

1. **Summary card** (navy): "10 days to go. Setup is next." with exam date, hours a week and mocks left on the LCD style.
2. **This week:** one card per day, today marked. Each task has an icon, words, minutes and a tick: Read, Practise, Reviews, Mock.
3. **Later weeks:** one line each, open to see the days.
4. **Done:** past days, closed. A finished day shows a tick. A missed day shows only its date and "Moved to Saturday".
5. **Change my plan:** a card with exam date and study days, each with "Change". It opens the questions from plan setup in a dialog, and shows what will change before saving: "Mock 2 moves from Sat 16 to Sun 17 January."

## Behaviour

- A task opens the right place, with the section and size already chosen. It ticks itself when finished. The learner can also tick a reading task by hand.
- Missed work slides to the next days with free time. The exam date never moves by itself.
- When the work no longer fits, the time check from the preview shows: move the date, or take the best plan that fits.
- A mock counts on the day it was taken. The mocks that are left take the last of the plan's mock days, so one taken early never moves the next one. Home, the mock list and exam day show the same dates: `mocksAhead()` in `src/lib/planMocks.ts`.
- Reviews come from the learner's own list (21), for today and the days ahead. Later returns follow the 1, 3, 7 rule from the last review. Dates move off rest days.
- A reading task takes the topic's reading time plus a fixed time for its quick check (`src/lib/planConfig.ts`). Practice in the same section fills the rest.
- The plan never asks for more new questions than the bank has. When a section runs out, it uses reading, mistakes and reviews.

## States

| State | What shows |
|---|---|
| Missed days | "We moved Thursday's work to Saturday." One line, can be closed |
| No exam date | "Working towards 14 February." with "Add my exam date" |
| Free account | Only what a free learner can do: 10 questions a day, reading and reviews. Below the plan, one separate card: "With full access: every practice question and 3 mocks." **Proposal** |
| Exam in two days or less | Reviews only: "Nothing new now." |
| Exam date has passed | "How did it go?" linking to exam day and after (29) |
| No plan yet | "Three short questions and you have a plan." linking to plan setup |
| Offline | Plan is readable. Ticks are kept and sent later |

## Sample data

Today Thu 14 Jan: reviews (6), then 20 Setup questions. Sat 16 Jan: mock 2. Sun 17 Jan: mock 3. Fri 22 and Sat 23 Jan: reviews only. Sun 24 Jan: exam.

## Images to make

Desktop; phone; the change dialog with its preview of what moves; a states sheet (missed days, free account, no date, last two days, time too short).

## Not in this round

Adding to a calendar.

## Never

Red missed days, streaks, "You're falling behind."
