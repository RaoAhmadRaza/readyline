# Build brief: screen 23, Account and settings (for a coding agent)

**Source of truth:** `docs/screens/23-account.md`. **Visual reference:** `references/screens/23-account-desktop.png`, `23-account-phone.png`, `23-refund-dialog.png`, `23-delete-dialog.png`, `23-states.png`. If they disagree: `docs/product-spec.md`, the lead's answers, the screen's file, this brief, the images.

## 1. Core rules

1. Nothing hidden: a refund that isn't possible says why, on the page and in the dialog.
2. Never: "Are you sure you want to lose your progress?" tricks, a survey that must be answered, a big red box.
3. No real email, payment or deletion of real data. Everything is sample data in memory.
4. The refund rule comes from `src/config/refunds.ts`, the receipts from `receiptsOf()`, the end of access from `lastAccess()`. None of them is written again here.
5. The server checks every rule again: the refund, the typed email, the exam date.

## 2. Page

One column of cards, 760 px. From 1024 px a list on the left jumps to each card. Each row is a name, its value and one action.

| Card | Rows |
|---|---|
| My exam | Exam, Exam date, Study days, Time zone, Extra time in mocks (None, +25%, +50%, **proposal**) |
| How it looks | Text size (Normal, Large, Larger), Less movement (Follow my device, Always on) |
| Access and receipts | Full access, each receipt with "View", refund |
| Login | Email, Log out, Log out on every device |
| Delete my account | A text button at the end |

## 3. Dialogs

| Dialog | Rules |
|---|---|
| Exam date, study days | The questions from plan set-up. "What changes" shows what moves before saving, from the same plan builder. "Keep my plan" saves nothing. Screen 22 uses the same dialogs |
| Time zone | A list of all zones. The plan's dates stay |
| Refund | Possible or not, why, both facts ("Bought 10 days ago. 1 mock started."), one optional question, then "Request sent. We reply within one working day." |
| Change my email | A link goes to the new address. The login changes only after "Use this email" is pressed on the page behind the link. It works once, for 1 hour. The page shows the current address partly hidden, and pressing the button logs the account out everywhere |
| Delete my account | What goes, what the law makes us keep, access ends without a refund. Practice sets, saved questions and the guest cookie go too. A refund request that is waiting stays, with the address to answer, and the dialog says so. The learner types their email. Focus starts on "Keep my account" |

## 4. States

On a development server, `/account?sample=<name>` opens each one: `free`, `ended`, `two-mocks`, `late`, `requested`, `new-email`, `no-date`, `no-plan`, `fails` (the first save fails).

- **Saved:** "Saved" beside the row for 2 seconds, announced politely.
- **Couldn't save:** the old value returns with "Couldn't save. Try again."
- **Offline:** a choice waits for the connection. Dialogs say what needs a connection and send nothing.

## 5. Text size and less movement

Sizes are in px all over the site, so a larger text enlarges the signed-in page as a whole: 1.1 and 1.2 times, with `zoom` in `src/components/look/look.css`. `<Look />` marks the page on the server, so the first paint has the right size. Pages in `src/app/(app)/` have it from the layout. **A signed-in page outside that folder must render `<Look />` itself.**

- Public pages follow the browser's own settings.
- Phones under 360 px stop at 1.1. Receipts print at normal size.
- Menus and tips are placed in screen pixels, so their portal stays at normal size and only what it holds grows.

## 6. Files

| File | Holds |
|---|---|
| `src/app/(app)/account/page.tsx`, `src/components/account/` | The page, its cards and pure `logic.ts` |
| `src/components/app-dialog/`, `src/components/plan-change/`, `src/lib/planChanges.ts` | Shared with screen 22 |
| `src/components/look/` | Text size and less movement |
| `src/mocks/account/` | Settings, refund requests, changed plans, what the page knows, deleting |
| `src/app/api/account/` | DELETE the account; `settings`, `plan`, `refund`, `email` |
| `src/app/auth/new-email/`, `src/app/api/auth/new-email/` | The page behind the link, and its button |

Small changes to shared code, each optional: `planBuilder.ts` (`mocksTaken`), `planStore.ts`, `mocks/auth.ts` (new email, every device, delete), log out (`everywhere`), `ContinueForm` (`action`, `label`), `ReportDialog` (less movement), the mock list and start (extra time).

## 7. Tests

`tests/account.test.mjs` and `tests/e2e/account.e2e.mjs`: every row and state, the refund rule and its reasons, a failed save, what a new date moves, extra time in a real mock, the email link (once, one hour, a taken address), every device, deletion, 320 to 1440 px at both text sizes, keyboard, reduced motion, axe.
