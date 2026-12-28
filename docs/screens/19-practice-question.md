# 19. Practice question and explanation

**Job:** answer a question, learn why, move on. This is the most-used screen, so it gets the most care.

**URL:** `/exams/[exam]/practice/[set]` · **Who:** Minahil, the only one who changes `src/components/question/`
**Arrives from:** choose practice (18), reviews (21), home (30).
**Goes to:** the end of the set (20).
**Builds on:** `01-question-card.md` and the existing `QuestionCard`. Add a `practice` context. Don't make a new card, and don't change how it works on question 1, the check or the guide.

## Layout

1. **Slim top bar:** "✕ Stop" on the left, "Setup · 7 of 20" in the centre, "Keys" on the right (desktop). Under it, a thin progress line. The menu is hidden.
2. **Question card**, 760 px wide.
3. After checking, the **explanation** opens below the options. On screens 1200 px and wider it may sit beside the card, so nothing jumps.

## New on the card

| Part | What it does |
|---|---|
| **Flag** | Marks the question for the end of the set. Icon and word: "Flag" / "Flagged" |
| **Save** | Keeps it in Saved questions (21). "Save" / "Saved" |
| **Trap label** | After checking, the most tempting wrong option gets a label "Trap" and one sentence: why it looks right, then why it isn't. Shown whether or not the learner chose it |
| **Deciding words** | After checking, the few words in the question that decide the answer are highlighted in mint, with "These words decide it." Screen readers hear the words in that line too |

Trap and deciding words are optional for each question. Without them, nothing shows and no gap is left. They are sent only with the answer, never before.

"I don't know", cross-out, report, reference code, reasons, "easy to mix up", source and guide link work as they do today.

## Question types to show

- One right answer
- "Choose 2"
- A short work story (up to about 80 words)
- Reading code: a short snippet and one question about it

## Exam style

The learner chooses, presses "Next", and sees no feedback until the end. They can go back and change an answer until they finish the set.

## Keyboard

1–6 choose · Enter checks, then goes on · F flags · S saves · X rules out · arrows move between options.

## States

| State | What shows |
|---|---|
| Right | "✓ Correct." and why |
| Wrong | "✗ Not quite. The right answer is B." and "This comes back tomorrow." |
| A review question | A small label above the question: "Review · 3 days later" |
| Checking takes over 3 s | "Still checking…" |
| Offline | Before checking: the choice is kept and checked later. The offline bar shows |
| Stop pressed | "Stop here? Your place is kept." with "Stop" and "Keep going" |
| Set open in another tab | The same message the check uses |

## Behaviour

- Choosing is instant. Saving happens in the background.
- The next question is loaded before it is needed.
- "Next" goes to the top of the new question, and focus moves to its text.
- Closing the page and coming back opens the same question.

## Sample data

Use the question about the cartridge path (`#B2C-0142`) and three more original samples: one "Choose 2", one story, one code snippet. Never copy or remember a real exam question.

## Images to make

Desktop before answering; desktop after a wrong answer with trap label, deciding words and reasons; phone before and after; a states sheet (choose 2, code question, story, right answer, flagged and saved, stop message, offline).

## Not in this round

Sure or not sure, notes, word meanings, memory tips.
