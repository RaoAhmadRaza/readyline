# 26. Result: ready or not yet

**Job:** answer "Can I book the exam?" in one sentence, prove it, and give one next step. This is the most important moment in the product.

**URL:** `/exams/[exam]/mocks/[attempt]/result` · **Who:** Haider
**Arrives from:** a finished mock (25), the mock list (24), home (30).
**Goes to:** practice (18), look back (27), exam day (29).
**Reuse:** the section bars from the check result (6), the LCD tile, the numbers in `src/config/ready.ts`.

## Layout, top to bottom

1. **The answer.** The switch from the landing page, still and in 2D, with one sentence beside it as the page's title:
   - Not yet: "Not yet. Setup is under 60%."
   - Ready: "Ready. Two good mocks, no weak section."
2. **Score:** `47/60` on the LCD, with a line showing the pass mark (39) and the ready line (45). Words say it too: "8 above the pass mark, 2 above the ready line."
3. **One next step** (mint button): "Practise Setup" or, when ready, "Get ready for exam day".
4. **The four rules,** each with ✓ or "Not yet" and its proof:

   | Rule | Mock 2 says |
   |---|---|
   | Two mocks in a row at 45 or more | ✓ 46, then 47 |
   | Both made of unseen questions | ✓ 0 repeated |
   | No section under 60% over both mocks | Not yet · Setup 8 of 14, 57%, needs 9 |
   | Latest mock under 14 days old | ✓ Today |

5. **Sections:** a bar for each, with its share of the exam ("11% of exam"), right answers out of total, the 60% line, the words "Under 60%" when it is below, and the change from the last mock: "Data management 11 of 14 · 1 more than mock 1".
6. **Look back:** "See all 60 questions" and "Gap report" (27).
7. Small line: "This is our practice result, not a Salesforce score or a promise that you will pass."

## The four versions to build

| Version | Sentence | Next step |
|---|---|---|
| Mock 1, 46 | "Not yet. One good mock so far." | Practise Setup |
| Mock 2, 47 | "Not yet. Setup is under 60%." | Practise Setup |
| Mock 3, 50 | "Ready. Two good mocks, no weak section." | Get ready for exam day |
| Below the pass mark, for example 35 | "Not yet. You're 10 below the ready line." Then the section costing the most marks | Practise that section |

Use the table of mocks in `SIGNED-IN.md` for every number. For mock 3, the section rule reads "Setup 10 of 14, 71%".

After mock 1, the section rule is neither ✓ nor "Not yet". It reads "Checked after mock 2", because 7 Setup questions are too few to judge alone. The first rule reads "Not yet · 46, one more to go".

If more than one rule fails, name the one that costs the most marks and list the rest under the rules.

## Motion

The score counts up, the bars fill, the switch moves once, the next step appears. Under 2 seconds in total, CSS only, skipped by any tap or key. Shown once: later visits open finished. Reduced motion shows the end state. "Not yet" and "Ready" get the same calm treatment.

## States

| State | What shows |
|---|---|
| Still scoring | "Counting your answers…" with the answer area held open, so nothing jumps |
| Ready but now older than 14 days | "You were ready on 17 January. Take one more mock to be sure." |
| Exam date is before the learner can be ready | Two honest choices: "Move my exam date" or "Make the best of the days left" |
| No mocks left | The next step is practice, never a dead end |
| Couldn't load | "We have your answers. The result will be here shortly." with "Try again" |

## Images to make

Not yet (mock 2) on desktop and phone; Ready (mock 3) on desktop and phone; a states sheet (mock 1, below pass, scoring, result too old).

## Never

"You failed", confetti, a predicted pass chance, comparison with others, or an upsell above the answer.
