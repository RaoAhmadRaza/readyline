# 25. Taking the mock

**Job:** feel like the real exam and never lose an answer. Calm above all.

**URL:** `/exams/[exam]/mocks/[attempt]` · **Who:** Haider
**Arrives from:** the start dialog (24).
**Goes to:** the result (26).
**Builds on:** `QuestionCard` with `context="mock"`, which already hides checking and explanations. If the card needs a change, ask Minahil. The landing page's mock demo (`src/components/mock/`) shows the look; don't reuse its GSAP motion here.

## Layout

1. **Slim navy bar:** "Mock 2" on the left; the clock on an LCD tile in the centre; "Finish" on the right. No site menu.
2. **Question card** on the left: "Question 23 of 60", "Flag", the question and options, then "Previous" and "Next".
3. **Question grid** on the right (desktop): 60 squares and a legend with counts: Answered, Flagged, Blank. On phones it opens as a bottom sheet from "23 of 60".

Grid squares differ by shape as well as colour: answered is filled, blank is an outline, flagged has a corner flag (on a filled or a blank square), the current one has a ring.

## Clock

- The server owns the end time. The page only shows it.
- Notices at 30 and 5 minutes: "30 minutes left." They sit beside the clock, never over the question, and are announced once.
- "Hide clock" hides the digits and changes to "Show clock". The two notices still show.
- No red, no flashing, no ticking sound.
- Extra time from the account (23) is included from the start.

## Finishing

"Finish" opens a review: "You have 3 blank and 5 flagged questions." with "Go to blank", "Go to flagged", mint "Submit my mock" and text "Keep working". With nothing blank or flagged: "All 60 answered."

**Time's up:** the page locks, saves what is there and says "Time's up. Your answers are in." Then the result opens. Blank answers count as wrong.

## Keyboard

1–6 choose · arrows left and right change question · F flags · G opens the grid. No key can submit the mock.

## States

| State | What shows |
|---|---|
| Refresh or closed page | The same question, answers, flags and clock |
| Offline | "You're offline. Keep going, your answers are kept here." The clock keeps running |
| Back online | "Back online. All answers saved." |
| Time ends while offline | Answers given before the end are sent when the connection returns. **The server decides what counts. To confirm** |
| Open in another tab | "This mock is open in another tab." with "Use it here" |
| Report pressed | The report dialog opens. The clock keeps running |
| Submit fails | "Not sent yet. Your answers are safe. Trying again." |

## Rules

- The right answers, topics and section names are **not** in the page or in any response before the mock is finished. Add a test for this.
- Choosing is instant; saving is in the background.
- Load the next few questions early.
- For this round, a small mock server in `src/mocks/` holds the end time, answers and score.

## Sample data

Question 23 on screen. Flagged: 7, 14, 23, 27, 52. Blank: 33, 46, 59. Clock: 21:40. Submitting gives 47 of 60, as on the landing page.

## Images to make

Desktop; phone with the question; phone with the grid open; the finish review; a states sheet (5 minutes left, clock hidden, offline, time's up, other tab).

## Never

Feedback on an answer, a pause button, encouragement messages, or decoration.
