# 1. Question card (shared piece)

**Job:** show one question, take an answer instantly, then explain every option. It is the most-used thing on the site, so it gets the most care.

**Used in:** exam page question 1 (screen 2), the 10-question check (4), guide quick checks (10). Later, unchanged, in signed-in practice. The timed mock uses a variant with no explanation (not a guest screen).

Built with Base UI Radio Group (one answer) and Checkbox Group (several answers).

## Anatomy, top to bottom

```
┌──────────────────────────────────────────────────────────────┐
│ APPLICATION DEVELOPMENT                         #B2C-0142  ⚑ │  ← meta row
│                                                              │
│ A developer adds a new controller route. Where do they set   │  ← question text
│ the cartridge path so the route is found?                    │
│                                                              │
│ ┌ code block (only for code-reading questions) ───────────┐  │
│ └─────────────────────────────────────────────────────────┘  │
│ Choose 2 · 0 of 2 chosen                                     │  ← only for several answers
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ (A)  dw.json                                         ⊘  │ │  ← option row + cross-out
│ └──────────────────────────────────────────────────────────┘ │
│   … B, C, D (up to 6) …                                      │
│                                                              │
│ [ I don't know ]                       [ Check answer ]      │  ← action row
└──────────────────────────────────────────────────────────────┘
          ▼ after checking, the explanation panel opens here
```

### 1. Meta row
- **Left: section name** in JetBrains Mono, uppercase, 13 px, letter-spacing 0.08 em, slate. Example: "APPLICATION DEVELOPMENT". No question count here; the check has its own progress bar (screen 4).
- **Right: reference code**, mono 13 px, slate, for example `#B2C-0142`. Stable for the life of the question, even when the option order changes. Clicking it copies "#B2C-0142" and shows a 1.5 s "Copied" tooltip. Used in reports and the corrections log.
- **Right: report button**, a small flag-outline icon with the visible label "Report" from 768 px up, icon only below. Opens the report dialog (screen 15). Available before and after answering.
- No "save" or "flag" button for guests. Save needs an account and the spec offers the account only at the plan. Flag belongs to the mock.

### 2. Question text
- General Sans, 20 px on desktop, 18 px on phone, line height 1.45, navy, max 68 characters per line.
- Plain sentences. Product names in normal text, code names in inline mono (`dw.json`).
- Scenario questions can run to about 80 words; the card grows, it never scrolls inside itself.

### 3. Code block (code-reading questions only)
- Editor style from the landing code-reading section: background `#021F45`, mono 15 px, line numbers in slate, keywords in mint, strings in cyan.
- Horizontal scroll inside the block on phones, never wrapped (wrapping changes the meaning of code). A thin scroll shadow on the right edge says there is more.
- Optional file name tab above it ("Product.js").
- Screen readers get the code as a `<pre><code>` with a label "Code, 6 lines".

### 4. "Choose 2" line (several-answer questions only)
- "Choose 2" in navy semibold, then "· 0 of 2 chosen" in slate. The count updates as boxes are ticked.
- Read by screen readers as part of the group label: "Choose 2 answers".

### 5. Option rows (2 to 6)
- Full-width rows, white, 1.5 px border `#C9D3E0`, radius 16 px, padding 16 px 20 px, min height 56 px.
- **Letter badge** on the left: A, B, C… in a 32 px circle (radio look for one answer, rounded square for several). The letters follow the shown order; the order is shuffled per learner, and the right answer's position is balanced across the bank.
- **Answer text** in General Sans 17 px, navy. Code answers in mono.
- **Cross-out button** on the right, a ⊘ icon, 44 × 44 px hit area, label "Rule out B". Toggling it strikes the text through, lowers it to 45 % opacity and keeps it selectable (ruling out is a note, not a lock). Hidden after the answer is checked.
- Whole row is the tap target, not only the circle.

**Row states**

| State | Look |
|---|---|
| Rest | White, grey border |
| Hover (fine pointer) | Border navy at 40 %, background `#F7FAFF` |
| Focus (keyboard) | 2 px navy ring, 2 px offset |
| Selected | Border 2 px navy, background pale blue `#E3EFFF`, badge filled navy with white letter |
| Ruled out | Text struck through, 45 % opacity |
| After check, right answer | Mint background, navy text, ✓ icon and the word "Correct" in the badge's place |
| After check, chosen and wrong | Tangerine 2 px border, tangerine ✗ icon, the word "Your answer" |
| After check, not chosen and wrong | Unchanged, 70 % opacity |

### 6. Action row
- **"I don't know"** (left): text-style button, navy, underlined on hover. Records "don't know", reveals the answer and the explanation. Counts as wrong in scoring, and is stored separately so the result can say "3 were don't know". Shown in the check and on question 1; hidden in guide quick checks.
- **"Check answer"** (right): the mint primary button, navy text, 52 px tall, radius 999 px. Disabled (40 % opacity, `aria-disabled`, still focusable with a tooltip "Choose an answer first") until a valid answer is chosen: one option, or exactly N for "Choose N".
- On phones the action row sticks to the bottom of the screen above the safe area while the card is in view, so the button is in thumb reach.

## After checking: the explanation panel

Opens directly below the options, pushing content down (no overlay, never covers an answer). Focus moves to the verdict line.

1. **Verdict line**: icon + word + sentence. "✓ Correct. B and D are both needed." or "✗ Not quite. The right answers are B and D." or for "I don't know": "The right answer is B." Navy text; the icon carries the colour (mint or tangerine).
2. **Every option, one reason each**, in the shown order: letter, ✓ or ✗, the option text in short, then one or two sentences why. Right ones first is tempting but wrong: keep the shown order so the learner can match them.
3. **"Easy to mix up"** box, only when the question has one: pale blue background, a short note such as "Cartridge path is set per site in Business Manager, not in `dw.json`, which only holds upload credentials."
4. **Source**: "Source: [page title] ↗" linking to the official documentation, opens in a new tab with `rel="noopener"`, and "checked 12 Dec 2026" in slate mono.
5. **Guide link**: "Read: Cartridge paths →" to the exact topic in the study guide (screen 10). Every question has one.
6. **Next button**: the context decides the label. Question 1: "Take the 10-question check". Check: "Next question" or, on 10, "See my result". Guide: none.

## Behaviour

- **Selecting is instant.** The row changes on pointer-down, no wait for the server.
- **Checking.** The answer is sent to the server, which returns right/wrong and the explanation. Right answers are never in the page before the learner answers, so the bank cannot be scraped from the HTML. While waiting (normally under 200 ms), the button shows a 16 px spinner and the label stays; after 3 s, "Still checking…" appears under it.
- **Check fails** (offline, server error): the selection is kept, a line appears under the button: "Couldn't check your answer. Check your connection." with "Try again". Retries automatically once when the connection comes back.
- **Changing your mind** is allowed until "Check answer". After that the answer is locked; there is no "undo".
- **Several answers**: ticking a third box when the question says "Choose 2" does not tick it; the "Choose 2" line flashes tangerine for 0.4 s and reads "You can choose 2. Untick one first." Scoring is all-or-nothing (partial credit is a later idea, for learning only).

## Keyboard

| Key | Does |
|---|---|
| 1–6 | Select option 1–6 (toggle for several answers) |
| Arrow up / down | Move between options (radio group behaviour) |
| Space | Select the focused option |
| X | Rule out the focused option |
| Enter | Check answer; after checking, go to the next step |
| Tab | Moves through options, I don't know, Check answer, Report |

Shortcuts do nothing while focus is in a text field (report dialog). A "Keys" link under the card opens a small list of them.

## Accessibility

- Question text is the group label (`aria-labelledby`); "Choose 2" is part of the description.
- After checking, the verdict is announced once through a polite live region.
- Option results are announced as "B, correct, your answer" or "A, wrong".
- Contrast: navy on white 14:1, navy on mint 9.7:1, slate on white 6.9:1.

## Motion (all under 0.2 s, none with reduced motion)

- Select: badge fills in 120 ms, row background fades 120 ms.
- Check: right row turns mint with a 1.02 scale pop (150 ms, back-out); wrong row border turns tangerine with a 2 px horizontal nudge (150 ms).
- Explanation panel: height opens in 200 ms, content fades up 8 px.

## Never

- Never show the explanation or the right answer before an answer or "I don't know".
- Never use colour alone for right and wrong.
- Never auto-advance after checking; the learner reads, then moves on.
- Never put the right answer in the HTML, a data attribute or a prefetched response before it is checked.
