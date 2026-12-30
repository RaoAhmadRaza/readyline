# Build brief: screen 19, Practice question and explanation (for a coding agent)

Build the page where a learner answers practice questions one at a time and learns why.

**Source of truth:** `docs/screens/19-practice-question.md`. **Visual reference:** the five approved images in `references/screens/`:

| File | Shows |
|---|---|
| `19-practice-question-desktop.png` | Desktop, before checking |
| `19-practice-question-desktop-after.png` | Desktop, after a wrong answer |
| `19-practice-question-phone.png` | Phone, before checking |
| `19-practice-question-phone-after.png` | Phone, after a wrong answer |
| `19-practice-question-states.png` | Choose 2, code, story, right answer, flagged and saved, offline, stop |

If documents disagree, this order wins: `docs/product-spec.md`, the lead's changes (section 2), the screen's file, this brief, `docs/design-handover.md`, the images.

**Core rules**

1. The right answer, the reasons, the trap and the deciding words reach the browser only after the learner checks that question. In exam style they never reach this page.
2. The learner never loses an answer.
3. Choosing is instant. Saving happens in the background.
4. Question 1, the check, the guide and the mock look and work exactly as before.

Labels used below: **New wording** = text that is not in the screen's file. Section 13 lists all of it.

---

## 1. Ground rules

### 1.1 Route and files

URL: `/exams/[exam]/practice/[set]`. The folder is named `[slug]`, as the other routes. It sits outside `(app)`, so there is no menu. The page calls `requireAccount()`.

| File | Holds |
|---|---|
| `src/app/exams/[slug]/practice/[set]/page.tsx` | Metadata, login check, `<PracticeRunner />` |
| `src/app/api/practice/[set]/…` | `GET` the set, `GET question/[n]`, `POST answer`, `PUT progress`, `POST finish` |
| `src/mocks/practice/bank.ts` | Sample questions **with** answers. `import "server-only"` |
| `src/mocks/practice/store.ts` | Sample sets in memory. `import "server-only"` |
| `src/components/practice/` | Everything around the card, CSS prefix `practice-` |
| `src/components/question/` | The card's new parts, CSS prefix `qc-` |
| `tests/practice.test.mjs`, `tests/e2e/practice.e2e.mjs` | Tests |

### 1.2 Limits

- Frontend and sample server only. No real login, database, email or payment. No new packages.
- No GSAP, Motion, Three.js, `<Sky />` or large images. CSS motion only, 200 ms or less.
- Everything new on the card is off unless the page asks for it.
- Two shared changes, approved by the lead, go in one commit of their own (section 14).

### 1.3 Tokens and fonts

The card's own variables (`--qc-navy`, `--qc-pale`, `--qc-mint`, `--qc-slate`, `--qc-border`, `--qc-tangerine`, `--qc-page`). Mint is `#A6E9C5`, and text on it is navy. Cabinet Grotesk: the Stop title. JetBrains Mono: top bar, reference code. General Sans: everything else.

### 1.4 Reuse

| Need | Use |
|---|---|
| Question | `QuestionCard` with `context="practice"` |
| Top bar look | The `app-bar-…` classes from `src/components/app-bar/app-bar.css` |
| Keys | `KeysPopover` |
| Offline | `OfflineBar`, `sendWhenConnected`, `onReconnect` |
| Loading, error and other-tab cards | `CheckSkeleton` and the `check-panel` classes |
| One tab at a time | `useTabClaim(set, "practice")` |
| Scoring | `score`, `validateBody` from `src/mocks/verdict.ts` |
| When a miss returns | `REVIEWS` in `src/config/reviews.ts` |
| Report | `<ReportHost />` once on the page |

---

## 2. Changes to the images

The first four are the lead's.

| # | In the image | Build it as |
|---|---|---|
| 1 | Section name in the top bar and on the card | Hidden on the card when the top bar shows the same name. A mixed set's bar can't name one section, so there the card shows it |
| 2 | On phones, Flag, Save and Report are 32 px tall | Each is at least 44 px tall |
| 3 | "Easy to mix up" on `#B2C-0142` | Left out in practice. Question 1 and the check keep it |
| 4 | (Data) | Trap and deciding words arrive only with the checked answer |
| 5 | Phone top row: section and Flag, then code, Report and Save | Code and Report on the first row, Save and Flag on the second. The review label and a mixed set's section name go above them |

Not in the images, built in the same style: the review label, "Still checking…", the set open in another tab, exam style.

---

## 3. Data

```ts
// Added to CheckResult. Only practice sends them.
trap?: { optionId: string; text: string };  // replaces that option's reason
decidingWords?: string;                     // an exact part of the question's text
comesBackInDays?: number;                   // after a miss: from REVIEWS

type PracticeSession = {
  id: string; exam: string;
  style: "practice" | "exam";
  name: string;            // "Application development", "All sections", "Reviews"
  isMixed: boolean;        // the card shows each question's section
  total: number; current: number;             // from 1
  flagged: number[]; saved: string[];         // question numbers; question ids
  answers: Record<number, string[]>;          // exam style only
  checked: { selected; dontKnow; result } | null;  // the current question, if already checked
  doneUrl?: string;        // only when finished
};
```

| Request | Answer |
|---|---|
| `GET /api/practice/[set]` | `PracticeSession` |
| `GET …/question/[n]` | `{ question, reviewDays? }`. No answer data |
| `POST …/answer` `{ n, selected, dontKnow }` | The result and the stored `selected`. The first answer counts. 409 in exam style |
| `PUT …/progress` `{ current?, flags?, saves?, answers? }` | `{ ok }`. `answers` in exam style only |
| `POST …/finish` | `{ doneUrl }`. Safe to repeat |

Every answer is `no-store` and private: a set that doesn't exist and someone else's set look the same (404).

**Sample sets**, for the signed-in learner, not in production:

| Address ends in | Set |
|---|---|
| `sample` | Application development, 20 questions, opens on question 7 (`#B2C-0142`) |
| `sample-exam` | The same in exam style, opens on question 7 |
| `sample-mixed` | "All sections" |
| `sample-review` | "Reviews", 6 questions, opens on question 3 |

Adding a number (`sample-2`, `sample-exam-3`) gives a fresh copy. There are four sample questions, so they repeat: 7 cartridge path, 8 choose 2, 9 story, 10 code, and again.

---

## 4. Layout

### 4.1 Top bar, 56 px, sticky, white

- **Left:** ✕ and "Stop". On phones only the ✕, named "Stop" for screen readers. 44 × 44 px at least.
- **Centre:** "Application development · 7 of 20", mono 13 px in capitals by CSS. Phones: 12 px, less letter spacing. A long name is cut with "…"; the count never is.
- **Right:** "Keys", desktop only.
- **Under it:** the progress line, 4 px, pale blue, filled navy to 7/20.
- The offline bar sits right under the line.

### 4.2 Card, 760 px wide

Page padding 36 px 24 px on desktop, 20 px 16 px on phones. Inside, from the top:

1. **Top row.** Left: the section name (mixed sets) and the review label. Right: code, Report (word only), Save, Flag. Save is the same pill as Flag, with a bookmark.
2. **Question text.** After checking, the deciding words have a mint background. Under the text, 15 px slate with a small mint swatch: "These words decide it."
3. Code block, or "Choose 2 · 1 of 2 chosen", when the question has it.
4. **Options.** After checking, the trap option gets a pale "Trap" pill at its right end, where the rule-out button was. The option stays faded, the pill doesn't.
5. "I don't know" and "Check answer".
6. **After checking:** verdict, "This comes back tomorrow." (16 px slate), one reason for each option, "Easy to mix up" when the question has it, source, guide link, "Next question →".

The explanation opens below the options at every width.

---

## 5. Exact wording

| Where | Words |
|---|---|
| Right | "Correct." |
| Wrong | "Not quite. The right answer is B." |
| "I don't know" | "The right answer is B." |
| After a miss | "This comes back tomorrow." If the setting changes: "This comes back in 3 days." |
| Trap | "Trap" |
| Trap sentence, `#B2C-0142` | "It looks right because every developer sets up this file, but it only holds upload settings for your code, not the site's cartridge path." |
| Deciding words | "These words decide it." Screen readers: "These words decide it: cartridge path." |
| Review | "Review · 3 days later". One day: "Review · 1 day later" |
| Slow | "Still checking…" |
| Flag, Save | "Flag" / "Flagged", "Save" / "Saved" |
| Next | "Next question →", last question "Finish set →" |
| Exam style | "Previous", "Next", last question "Finish set" |
| Stop | "Stop here?" · "Your place is kept." · "Stop" · "Keep going" |
| Other tab | "This set is open in another tab." · "Use this tab instead" |
| Offline | The offline bar's own text. Under the button: "You're offline. We'll check it when you're back." |
| Question didn't load | "We couldn't load the question." · "Try again" |
| No such set | "We can't find this practice set." · "Back to practice" |
| Finish failed | "Couldn't finish the set. Your answers are saved." · "Try again" |
| Saving keeps failing | "Not saved yet. Your answers are safe. Trying again." |

---

## 6. States

| State | What happens |
|---|---|
| Loading | The check's still outline of a card. No shimmer |
| Nothing chosen | "Check answer" is pale. Pressing it says "Choose an answer first" |
| Checking | Spinner in the button. After 3 s: "Still checking…" |
| Check failed | The card's own "Couldn't check your answer. Check your connection. Try again" |
| Offline before checking | The choice is written to this device and sent when the connection is back |
| Closed while checking | On return it is sent again. The first answer the server got counts |
| Checked, then closed | The same question opens, still checked |
| Reviewed question wrong again | "This comes back tomorrow.", as for any miss |
| Flag or Save offline | Shows at once, kept on this device, sent later |
| No trap or deciding words | Nothing shows and no gap is left |
| Other tab | The card is replaced by the message. "Use this tab instead" takes over with the latest answers |
| Finished set opened again | Goes to the end of the set |

**Stop** opens a dialog. Focus starts on "Keep going"; Esc and a click outside keep going too. "Stop" opens `/exams/[exam]/practice`.

**The end** opens `/exams/[exam]/practice/[set]/done` and replaces the page in history. That is screen 20, which doesn't exist yet, so it shows "not found" for now. Don't build a stand-in.

---

## 7. Exam style

- "Previous" and "Next" under the options. On phones they sit in a bar at the bottom.
- No "Check answer", no "I don't know", no feedback, nothing about right or wrong in any response.
- Going back shows the earlier choice, and it can be changed until the set is finished.
- A question can be left blank. Blank counts as wrong, as in the mock.
- "Previous" is off on the first question.
- Answers are saved in the background and kept on this device until the server has them.

---

## 8. Keyboard

| Key | Does |
|---|---|
| 1–6 | Choose an option |
| ↑ ↓ | Move between options |
| X | Rule out the focused option |
| Enter | Checks, then goes on. In exam style: next question |
| F | Flag |
| S | Save |
| Tab | Options, "I don't know", "Check answer", then the rest |

Holding a key never repeats F, S or Enter. Keys do nothing while the learner types or a dialog is open. The "Keys" list shows F and S, and the right meaning of Enter for the style.

---

## 9. Phone and zoom

- Below 768 px: 16 px page margins, the card's 20 px padding.
- Code and Report on one row, Save and Flag on the next, each at least 44 px tall.
- "Check answer" stays in reach at the bottom while the card is on screen. After checking, "Next question →" is in a bar at the bottom.
- After checking, the page scrolls to the verdict.
- The bars respect `env(safe-area-inset-bottom)`.
- No sideways scrolling at 320 px, which is also 1280 px at 400% zoom. Only code scrolls inside its block.

---

## 10. Accessibility

- One `h1`, for screen readers: "Practice: Application development". `<main>`, a labelled header.
- The progress line is a progress bar that reads "Question 7 of 20".
- After "Next", the page is at the top, focus is on the question's text, and "Question 8 of 20" is announced once.
- After checking, focus moves to the verdict.
- Flag and Save use `aria-pressed`. Trap is part of the option's name: "A, dw.json, wrong, trap".
- Right, wrong and trap always have a word, never colour alone.
- Navy focus ring, 2 px with a 2 px gap.

---

## 11. Motion

| Element | Behaviour |
|---|---|
| Next question | The new card is there at once and arrives in 200 ms, 24 px sideways. "Previous" comes from the other side |
| Progress line | 200 ms |
| Trap pill, deciding words | Fade in, 120 ms |
| Stop dialog | Fade and grow from 98%, 160 ms |
| Phone bar | Slides up, 150 ms |
| Reduced motion | Everything is instant |

Keys never wait for an animation.

---

## 12. Tests

**Unit** (`tests/practice.test.mjs`): the session and questions of every sample set carry no answer data · the trap and deciding words come with the answer · deciding words are an exact part of the text · the trap is a wrong option · no "Easy to mix up" on `#B2C-0142` in practice, still there on question 1 · right answers aren't all in one position · the first answer counts · exam style refuses `answer` and gives no result · another learner's set is separate · progress merges and nothing is lost when a save fails · wording for days.

**Browser** (`tests/e2e/practice.e2e.mjs`): every state in section 6 · every key · network responses searched for answers before checking · exam style there and back · phone sizes of Flag, Save and Report · focus and announcements · reduced motion · 320 px · an axe scan.

**Unchanged screens:** the existing tests for question 1, the check, the guide and the mock pass, and their screenshots at 375, 768 and 1440 px are the same before and after.

---

## 13. New wording to confirm

"Finish set →" and "Finish set" · "This set is open in another tab." (the check says "This check…") · "Reviews" and "All sections" in the top bar · "We couldn't load the question." · "We can't find this practice set." · "Couldn't finish the set. Your answers are saved." · "Not saved yet. Your answers are safe. Trying again." · the reasons under the story question `#B2C-0145`, for a subject expert.

---

## 14. Shared changes, approved by the lead

Separate commit. Nothing else in these files changes.

1. **Report.** `practice` is an allowed context in `src/components/report/server.ts` and in `QuestionContext`. The story question's public part, never its answer, is in the list in `src/mocks/reports.ts`.
2. **Other tab.** `useTabClaim(id, kind = "check")`. Practice has its own key (`rl:practice-lock:{set}`) and channel, so a check and a practice set can run in two tabs. `CheckRunner` doesn't change, and neither does the mock's own lock. The key is in `src/config/storage.ts`.

---

## 15. Asset request

- **A. Required:** none. Icons are drawn in code.
- **B. Optional:** none.
- **C. Decisions:** sections 13 and 14.
