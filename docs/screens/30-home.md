# 30. Home screen

**Job:** answer three things in five seconds: what do I do today, am I ready, what is still weak.

**URL:** `/home` · **Who:** lead, built last, because it shows results from every other screen
**Arrives from:** login (17), the menu.
**Look:** the landing page's home section (`docs/sections/06-home-bento.md`) shows this screen as a promise. Keep its order and calm. Don't reuse its GSAP motion.

## Layout

**Today comes first,** and is the largest thing on every screen size.

1. **Header line:** "Thursday 14 January · 10 days to your exam"
2. **Today** (big card): "45 minutes today."
   - Reviews · 6 questions · 9 min
   - Practise · 20 Setup questions · 30 min
   - A mint button on the first open task only: "Start reviews". The others are plain rows that also open.
   - Finished tasks get a tick and stay.
3. **Am I ready?** The switch, small and still, with one sentence: "Not yet. One good mock so far." Then the four rules as short rows. Opens the latest result (26).
4. **What is weak:** the sections, most marks at risk first, with the 60% line. "Setup 57%, about 3 marks." Opens practice with the section chosen.
5. **Next mock:** "Mock 2 · Saturday 16 January".
6. **Continue,** only if something is unfinished: "Setup set, question 7 of 20".

Desktop: Today takes about 60% on the left; the other cards stack on the right. Phone: one column in the order above.

## Rules for Today

- A running mock replaces everything: "Mock 2 is running. 48:12 left."
- Reviews come before new questions.
- On a rest day: "Nothing planned today. Enjoy it." with one text link, "Do 10 questions anyway".
- When all is done: "Done for today." Nothing else asks for attention.

## States

| State | What shows |
|---|---|
| First visit | "Start here: your first practice set." No empty charts; ready and weak areas say what will fill them |
| No plan | Two questions make one (7) |
| Free account | Today holds only what a free learner can do. One quiet card: "See what full access adds". **Proposal** |
| Ready | "Ready. Book your exam." with exam day (29) as the main button |
| Missed days | "We moved Tuesday's work to Saturday." One line, can be closed |
| Exam day and after | "Today. You've done the work.", then "How did it go?" |
| Two exams | The menu's exam name switches the whole page |
| Access ended | "Your access ended. Results, reviews and the guide are still here." **Proposal** |
| Offline | The last saved view, with the offline bar |
| Loading | Card shapes in their final size, so nothing jumps |

## Numbers

Every number comes from the same functions as its own screen: reviews from 21, today from 22, the answer from 26, strength from 18. Never work it out again here.

## Images to make

Desktop; phone; a states sheet (first visit, done for today, free account, ready, mock running, rest day).

## Never

Streaks, points, leaderboards, a wall of statistics, or a sales banner above Today.
