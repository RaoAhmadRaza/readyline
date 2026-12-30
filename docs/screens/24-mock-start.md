# 24. Mock list and start

**Job:** show which mocks are left, say exactly what is about to happen, and start one on purpose.

**URL:** `/exams/[exam]/mocks` · **Who:** Haider
**Arrives from:** the menu, today's list on home (30), the plan (22), a result's next step (26).
**Goes to:** taking the mock (25), or a past result (26).

## Layout

1. **Title:** "Full mocks" · "60 new questions, 105 minutes, like the real exam."
2. **Next mock card** (navy, the one main thing):
   - "Mock 2" · "Planned for Saturday 16 January"
   - LCD line: `60 questions · 105:00`
   - "None of these questions are in practice."
   - Mint button: "Start mock 2"
3. **Finished mocks:** one row each: name, date, score, "Above the ready line" or "Below the ready line", and "See result".
4. **Later mocks:** "Mock 3 · planned for Sunday 17 January".
5. **What makes you ready:** the four rules in short, with a link to the method page.

## Start dialog

Title: "Ready to start mock 2?" Four short lines:

- "105 minutes. The clock keeps running if you close the page."
- "No answers or explanations until you finish."
- "You can flag questions and come back."
- "Lost connection? Your answers are kept on this device and sent when you're back."

If this start affects the refund, say so here: "This is your second mock. Once you start the clock, a refund isn't possible." The rule comes from `src/config/refunds.ts`.

Buttons: mint "Start the clock", text "Not now". Focus starts on "Not now".

## States

| State | What shows |
|---|---|
| Mock running | "Mock 2 is running. 48:12 left." with "Go back to it". Nothing else can be started |
| Free account | A real preview of the mock screen and result, labelled "Example", then "Full mocks come with full access" and "See what you get" |
| Two mocks close together | "You took mock 1 today. A gap of a day or more gives a fairer result." The button still works. **Proposal** |
| None left | "You've used all 3 mocks. Keep practising your weak sections. We'll tell you here when a new one is ready." No date unless there is one |
| Exam tomorrow | "Your exam is tomorrow. Rest is worth more than a mock tonight." The button still works |
| Offline | "Connect to start a mock." |

## Sample data

Today Thu 14 Jan: mock 1 finished on Sun 10 Jan with 46, mock 2 next, mock 3 later.

## Images to make

Desktop; phone; the start dialog; a states sheet (mock running, free account, none left, offline).

## Never

Locked padlocks everywhere, "Only 1 left!", or a retake of the same mock that counts towards "ready".
