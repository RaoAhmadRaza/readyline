# 4. The 10-question check

**Job:** in a few minutes, find which exam sections are costing the learner the most marks. Calm, no timer, no account.

**URL:** `/exams/[exam]/check`. Client-rendered app screen inside the prebuilt shell. No GSAP, no 3D, no clouds.
**Arrives from:** question 1's button, the exam page `#check` block, the continue banner.
**Goes to:** the result (screen 6) after question 10. "Leave" returns to the exam page.

## What is in the check

| Exam | Questions per section (10 total) |
|---|---|
| B2C Commerce Developer | Setup 1 · Working with a site 1 · Data management 3 · Application development 5 |
| Agentforce Sales Consultant | Sales lifecycle 2 · Consulting and implementation strategies 3 · Practical application 2 · Data management 2 · Predictive and generative AI 1 |

- Two versions per exam (20 check questions, kept apart from practice and mocks, spec §2). A first check uses version A; "Retake with new questions" uses B. After both, a retake reuses A and says so: "You have seen these questions before."
- Order: mixed sections, not grouped, so the learner does not see "five in a row on one topic". Starts with an easier question to build momentum. The order is fixed per version so results compare.
- Option order is shuffled per learner; right answers are spread evenly across positions.

## Layout

```
┌───────────────────────────────────────────────────────────┐
│ ← Leave        B2C COMMERCE DEVELOPER · CHECK             │  ← top bar (replaces the site header)
│ ▰▰▰▱▱▱▱▱▱▱   Question 3 of 10                             │  ← progress
├───────────────────────────────────────────────────────────┤
│                                                           │
│                [ question card, screen 1 ]                │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

### Top bar (this screen hides the normal header, like an exam)
- **Left: "← Leave"**, text button. Goes back to the exam page. No confirm dialog: progress is already saved on this device. A toast on the exam page says "Saved. Continue any time on this device."
- **Centre: context** in mono 13 px, slate: "B2C COMMERCE DEVELOPER · CHECK".
- **Right: "Keys"** (desktop only), opens the shortcuts list.
- White background, 1 px bottom border `#D9E1EC`, 56 px tall. Sticky.

### Progress
- 10 segments, 6 px tall, 4 px gaps, radius 3 px. Answered segments navy, current segment sky, upcoming pale blue. Segments do not show right/wrong (the score comes on the result, all at once).
- Text beside it: "Question 3 of 10" in General Sans 15 px. Read by screen readers as "Question 3 of 10".
- No timer anywhere.

### Question card
- The shared card (screen 1), centred, max width 760 px, 32 px from the progress bar.
- Shows: section name, reference code, report, question, options, "I don't know", "Check answer".
- No save, no flag.
- After checking: explanation panel, then **"Next question →"** (mint). On question 10: **"See my result →"**.

## Behaviour

- **Every answer is saved on this device** as soon as it is checked: exam, version, question id, chosen options, right/wrong, don't-know, time on question, timestamp. Saved to the server too (anonymous guest id), so it can move into an account later and so nothing is lost if storage is cleared mid-check.
- **Next question is already loaded** while the learner reads the explanation (question text and options only; never its answer).
- **Back button / swipe back** goes to the previous question in its checked state (read-only). Answers cannot be changed after checking.
- **Refresh** returns to the same question in the same state.
- **Closing the tab** keeps everything. Coming back shows the continue banner (screen 5).
- **Two tabs open**: the second tab shows "This check is open in another tab" with "Use this tab instead".
- **Finishing**: after question 10 is checked, the check is marked finished and the result is calculated from the saved answers (screen 6). The result is a page of its own, so it can be revisited and shared with oneself.

## Keyboard

Card keys (1–6, arrows, X, Enter) plus: **N** or **Enter** after checking = next question. **Esc** does nothing (no accidental leaving).

## States

| State | What the learner sees |
|---|---|
| Loading the first question | The card's outline with grey lines for text (skeleton), same size as a real card so nothing jumps |
| Question failed to load | "We couldn't load the next question." + "Try again". Answers so far are safe |
| Offline while answering | Selection works; "Check answer" waits and shows "You're offline. We'll check it when you're back." |
| Storage blocked (private mode) | One line under the progress: "This browser won't keep your progress if you close it." The check still works |
| Version B also finished | Start screen says "You have done both versions. This retake repeats version A." |

## Phone (375 px)

- Top bar: "←" icon only (label "Leave the check"), context shortens to "CHECK · 3/10"; progress bar full width under it.
- Card edge to edge with 16 px margins; action row sticks to the bottom.
- After checking, the page scrolls so the verdict line sits near the top; "Next question" sticks to the bottom.

## Motion

- Between questions: the old card slides 24 px left and fades (150 ms), the new one comes from 24 px right (200 ms). Reduced motion: instant swap.
- Progress segment fills in 200 ms.

## Accessibility

- Each question change moves focus to the question text and announces "Question 4 of 10".
- Page title updates: "Question 4 of 10 · Check · Readyline".

## Never

- No timer, no countdown, no "hurry".
- No account or email prompt during the check.
- No score until the end; no right/wrong colours on the progress bar.
