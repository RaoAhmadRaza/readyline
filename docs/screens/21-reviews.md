# 21. Reviews, mistakes and saved questions

**Job:** bring back what the learner got wrong until they know it, and keep their mistakes in one place.

**URL:** `/exams/[exam]/reviews` · **Who:** Minahil
**Arrives from:** home (30), the number on the menu, choose practice (18), the end of a set (20).
**Goes to:** the practice question (19), in review mode.

Three tabs: **Due today**, **All mistakes**, **Saved**. The address keeps the tab (`?tab=mistakes`).

## Tab 1. Due today

1. **Title:** "6 reviews due today." · "About 9 minutes, from all sections."
2. **Start button** (mint): "Start reviews".
3. **How it works,** three steps in a row: "1 day later", "3 days later", "7 days later, then it leaves your list". Under it: "Get one wrong and it starts again from 1 day."
4. **Coming up:** the next seven days with a count for each: "Fri 3 · Sat 5 · Sun 0 …".

The gaps come from `src/config/reviews.ts`. Each gap is counted from the last review, not from the first miss.

## Tab 2. All mistakes

- "17 questions you still get wrong", grouped by section, most marks at risk first.
- Each row: the question's first line, its topic, how many times missed, and when it returns ("Back on Sat 16 Jan").
- Filter by section. Button: "Practise these" (10 at a time).
- A cleared question leaves the list. A small line keeps the good news: "23 cleared so far."

## Tab 3. Saved

- Questions the learner saved, newest first, with the section and the date.
- Open one to read it with its explanation. "Remove" can be undone for a few seconds.

## States

| State | What shows |
|---|---|
| Nothing due | "Nothing due today. Next: 3 on Friday." and a button "Practise something new" |
| Missed some days | "9 reviews are waiting. Do them all, or start with 5." No red, no "overdue" |
| No mistakes yet | "Questions you miss will collect here." |
| Nothing saved | "Press Save on any question to keep it here." |
| Offline | Lists still show. "Connect to start your reviews." |

## Rules

- Mock questions never appear in reviews, or a later mock would no longer be unseen. The mock result (26) links to guide topics and practice questions on the same topic instead. **To confirm**
- A free account has all of this for the questions it can practise.

## Images to make

Desktop, Due today; desktop, All mistakes; phone, Due today; a states sheet (nothing due, missed days, the empty tabs, saved).

## Never

"Overdue", red numbers, streaks or guilt.
