# Build brief: screen 21, Reviews, mistakes and saved questions

Bring back what the learner got wrong until they know it, and keep their mistakes and saved questions in one place.

**Source of truth:** `docs/screens/21-reviews.md`. **Visual reference** in `references/screens/`. These are HTML mockups made by Claude Code with the site's own fonts and colours, not generated images:

| File | Shows |
|---|---|
| `21-reviews-desktop.png` | Due today |
| `21-reviews-mistakes-desktop.png` | All mistakes |
| `21-reviews-phone.png` | Due today, phone |
| `21-reviews-states.png` | Nothing due, missed days, offline, both empty tabs, saved with Undo |

If documents disagree: `docs/product-spec.md`, the screen's file, this brief, `docs/design-handover.md`, the images.

## 1. Core rules

1. A miss returns after 1, 3 and 7 days (`src/config/reviews.ts`). Each gap counts from the last review.
2. Right on a due question: the next gap. Right at 7 days: it leaves the list. Wrong at any time: back to 1 day.
3. Right before it is due ("Practise these") changes nothing: the date stays.
4. No right answer reaches the browser from the first two tabs. A saved question comes with its explanation only when the learner has already checked it.
5. Mock questions never appear here. **To confirm** by the lead.
6. Never "overdue", red numbers, streaks or guilt.

## 2. Files

| File | Holds |
|---|---|
| `src/app/(app)/exams/[slug]/reviews/page.tsx` | Login check, the tab in the address, loading |
| `src/app/api/reviews/[exam]/start/route.ts` | `POST { from: "due", limit? }` or `{ from: "mistakes", section? }` → `{ url }`. 409 when nothing is left |
| `src/app/api/reviews/[exam]/saved/route.ts` | `PUT { id, savedAt }`. `null` removes, a time puts it back where it was |
| `src/components/reviews/` | The page, CSS prefix `reviews-`. `logic.ts` is pure |
| `src/mocks/reviews/` | Sample data. `import "server-only"` |
| `tests/reviews.test.mjs`, `tests/e2e/reviews.e2e.mjs` | Tests |

**Reused:** `QuestionCard` (read only), `ReportHost`, the practice runner (19) and its end (20), `OfflineBar`, the connection helpers, the icons.
**Changed:** `src/mocks/practice/store.ts` (saved questions keep their time, a set can be added), `src/mocks/practice/done.ts` (reviews left after a session), `src/mocks/home.ts` (the sample learner's reviews come from here).

## 3. Layout

Column 1120 px. Tabs, then one panel. Phone: 16 to 20 px margins, everything stacked, buttons full width.

- **Tabs:** pills, 48 px (44 on phones), selected navy. Each shows its count. The address keeps the tab: none, `?tab=mistakes`, `?tab=saved`.
- **Due today:** a white card with the title (44 px, 32 on phones), one line and the mint button. Then "How it works" and "Coming up" side by side.
- **All mistakes:** title, "23 cleared so far.", the section filter, "Practise these". One card for each section, most marks at risk first; inside it, the next to return first. Rows can't be opened: reading the answer would spoil the review.
- **Saved:** one card, newest first. A row opens the question with its explanation.

## 4. Wording that isn't in the screen's file

"Due today" · "Missed once", "Missed 3 times" · "10 at a time" · "Start all 9", "Start with 5" · "3 saved questions" · "Removed.", "Undo" · "Not checked yet" · "from 2 sections" · "Your mistakes" (the set's name) · "Connect to practise these." · "We couldn't start your reviews. Try again." · "We couldn't open these questions. Try again." · "We couldn't remove it. Try again." · "We couldn't put it back. Try again." · "This list has changed. It's up to date now." · "We couldn't load your reviews." · "Nothing is lost."

## 5. States

| State | What happens |
|---|---|
| Nothing due | "Next: 3 on Friday." Without a next one, no line. "Practise something new" opens practice (18) |
| Missed some days | Two buttons when more than 5 wait. Otherwise one |
| Starting | The button is busy. Twice is once |
| Offline | Tabs, filter and saved explanations still work. The start buttons are pale and say why. A removal is sent when the connection is back |
| Remove | The row becomes "Removed. Undo" for 10 seconds. Undo puts it back in the same place |
| Saved, never checked | The row can't be opened: "Not checked yet" |
| Back from a session | The page reads the lists again |
| Loading, failed | Still outline; "We couldn't load your reviews." with "Try again" |

## 6. Accessibility and motion

One `h1` in each panel. Real tabs (arrow keys). Removing moves the focus to "Undo"; when the row goes, to the next row. Removals and errors are announced. Targets at least 44 px. Text at least 13 px. CSS motion of 160 ms or less, none with reduced motion.

## 7. Development samples

`/exams/b2c-commerce-developer/reviews?sample=` `day`, `none-due`, `missed`, `new`, `slow`, `failed`. Works for any signed-in learner on a development server. It starts that sample afresh when it differs from the one shown before.

The sample has 17 mistakes: 6 due on Thursday 14 January, then Fri 3, Sat 5, Mon 1, Thu 2. Only 4 have a full question; in a session the others borrow one of those 4.

## 8. Tests

**Unit:** the gaps, the reset and clearing · totals agree with the sample · every state's words · order of sections and rows · no answers in the first two tabs or for an unchecked saved question · another learner sees nothing · sessions move the dates · home, the menu and screen 20 show the same count.

**Browser:** every state · tabs, address and keyboard · a full session and back · filter and practise · remove, undo, failure, offline · 320, 375, 768, 1440 px · axe.

## 9. Asset request

None.
