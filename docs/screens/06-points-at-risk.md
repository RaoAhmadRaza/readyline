# 6. Points at risk (the check result)

**Job:** in one sentence, tell the learner which section to fix first, ranked by the marks it costs in the real exam. Then one next step: the plan.

**URL:** `/exams/[exam]/check/result`. App screen, no clouds, no GSAP.
**Arrives from:** the last question of the check, the continue banner.
**Goes to:** plan setup (screen 7), the guide (9, 10), a retake (4).

The score is **never** behind an email form.

## The rule

> Points at risk = questions this section has in the exam × share of check answers in that section that were wrong (don't-know counts as wrong)

Exam questions per section: B2C Setup 7, Working with a site 7, Data management 14, Application development 32. Sales: Sales lifecycle 12, Consulting 15, Practical application 14, Data management 11, AI 8.

Example (B2C): 3 of 5 right in Application development → 32 × 40 % = 12.8, shown as "≈ 13". 0 of 1 in Setup → 7 × 100 % = 7. Application development ranks first even though Setup's percentage is lower. Ties: the bigger section first.

## Content, top to bottom

### 1. Summary
- Eyebrow, mono: "YOUR 10-QUESTION CHECK · B2C COMMERCE DEVELOPER".
- **The sentence** (Cabinet Grotesk 40 px desktop / 28 px phone, navy): "You got 6 of 10. Application development is costing you the most. Start there."
- **Score** in DSEG7 digits on a navy LCD tile like the landing: "6/10". Counts up from 0 (under 1 s, skip on click or reduced motion).
- A small line under it if any: "3 were 'I don't know'."
- **Early-estimate note** (pale blue box, info icon): "Ten questions give an early estimate. It gets sharper with every question you practise."

### 2. Sections ranked by points at risk
A list, one row per section, highest risk first:

```
1  Application development      53% of exam   3 of 5 right   ≈ 13 marks at risk   [Start here]
   ███████████████████▒▒▒▒▒  (bar: marks at risk out of the section's 32)
2  Setup                        11% of exam   0 of 1 right   ≈ 7 marks at risk
3  Data management              24% of exam   2 of 3 right   ≈ 5 marks at risk
4  Working with a site          12% of exam   1 of 1 right   0 at risk
```

- Rank number in mono. Section name in General Sans 18 px semibold.
- "53 % of exam" in slate; "3 of 5 right" in navy; "≈ 13 marks at risk" with a tangerine dot (0 at risk gets a mint dot and "0 at risk").
- Bar: the section's exam questions as the track (length proportional to its weight, so sections compare at a glance), the at-risk part filled tangerine.
- First row gets a navy "Start here" tag.
- Each row expands (Base UI Collapsible) to show: the check questions from that section with right/wrong icons, and a link "Read the guide: Application development →".
- Sections with only one check question get a slate note: "Based on 1 question." The spec's 60 % rule is not applied here; it needs mocks.

### 3. Total line
- "In total, about **25 of 60** exam marks look at risk. The pass mark is 39 of 60."
- When 60 minus the marks at risk reaches the pass mark (21 or fewer at risk for B2C, 16 or fewer for Sales), the line reads: "On these 10 questions you'd be above the pass mark. That's a start, not a verdict: 'ready' needs two full mocks." The words "you will pass" never appear.

### 4. Next step
- **"Build my study plan →"** (mint, large). Sub-line: "Your exam date and free evenings → a day-by-day plan, weak sections first."
- Secondary: "Review my 10 answers" (opens all ten questions read-only with explanations, in order), "Retake with new questions" (version B), "Read the study guide".
- Link in slate: "How points at risk work →" to `/method#points-at-risk`.

## States

| State | What changes |
|---|---|
| 10 of 10 right | Sentence: "You got 10 of 10. No section is losing marks on this check." Note: "Ten questions can't show you're ready. A plan with practice and two mocks can." Next step stays the plan |
| 0 of 10 or all "I don't know" | Sentence: "That's the starting line. Application development is where the most marks are, so start there." Calm, no red wall: bars in tangerine at 60 % opacity |
| Opened without a finished check | Redirect to the check (or the exam page if nothing started) |
| Guest storage cleared but server has it | Result loads from the server by the guest id |
| Retake finished | Shows the newer result, with "Last time: 6 of 10" next to the score |

## Phone (375 px)

- Sentence first, then the LCD score smaller beside the eyebrow.
- Section rows stack: name and "Start here" on line 1, three facts on line 2, bar on line 3.
- "Build my study plan" sticks to the bottom once the list is reached.

## Motion (under 2 s total, skippable by tap/click/key, none with reduced motion)

1. Sentence fades in (200 ms).
2. Score counts up (≤ 800 ms).
3. Section rows appear top to bottom, 60 ms apart; bars grow from 0 (300 ms each).
4. Next-step button appears last (200 ms).

## Accessibility

- The sentence is the H1. The list is an ordered list, each row's text complete without the bar.
- Bars have `aria-hidden`; their numbers are in the text.

## Never

- No email gate, no "unlock your full report".
- No fake percentile ("better than 72 % of learners").
- No "you will pass".
