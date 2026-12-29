# Build brief: login, first set-up and signed-in menu (screen 17)

Build three things: the **login page** (`/login`), the **first set-up** (`/start`) and the **menu** every signed-in screen uses.

`docs/screens/17-login.md` is the source of truth. The five images are the visual reference. Where they disagree, the screen file wins, then this brief, then the images.

| Image | File in `references/screens/` | Shows |
|---|---|---|
| A | `17-login-desktop.png` | Login, desktop |
| B | `17-login-setup-desktop.png` | First set-up, desktop |
| C | `17-login-states.png` | Eight login states |
| D | `17-login-menu.png` | Desktop menu, five selections and two open menus |
| E | `17-login-phone.png` | Phone: login, set-up, menu |

**The core rules**

1. **One form for everyone.** Logging in and signing up are the same action. The page never says whether an email already has an account.
2. **Nothing a guest did is lost.** Their check and plan move into the account, and the page says so.
3. **One menu.** Haider's and Minahil's screens get it by where their page file sits. They never build or import one.
4. **Frontend round.** Sign-in stays on the existing stand-in in `src/mocks/auth.ts`. No real email is sent.

When done, output an **Asset Request** (section 16). Do not generate images. Do not use stock images or outside image addresses.

---

## 1. What exists and what is missing

**Reuse**

| Need | Use |
|---|---|
| Sending a link, limits, expiry, sessions, moving guest work | `src/mocks/auth.ts`, `src/mocks/authRules.ts` |
| Email check, `a***@` masking, link lifetime (1 hour), resend wait (30 s), send limit (5 an hour) | `src/lib/emailLink.ts` |
| Form logic, countdown, error wording | `src/components/plan-preview/AccountOffer.tsx` |
| Date and weekday questions, validation, drafts | `src/components/plan/` |
| Guest progress on this device | `deriveProgress` in `src/lib/progress.ts` |
| Slim top bar, offline bar, keyboard detection | `AppTopBar`, `OfflineBar`, `useKeyboardOpen` in `src/components/plan/hooks.ts` |
| Icons already drawn | cloud-off (`src/components/report/icons.tsx`), tick, circled "!", spinner |

**Missing today**

- No page or link leads to a login.
- A link can only be requested with a plan (`intent: "save-plan"` plus a `planId`).
- There is no log-out.
- "Signed in" is stored twice: the server cookie `rl_session`, and the test value `rl:mock-session` that pricing and the report dialog read.
- `/exams/[slug]/my-plan` and `/exams/[slug]/mocks` don't exist, so two menu items would lead to a 404.

This brief fixes all five.

---

## 2. Look

**Colours:** navy `#032D60` · sky `#0B5FD9` (menu bar, links) · cloud `#F3F8FF` (page) · white · pale blue `#E3EFFF` (saved-work row, selected exam, offline notice) · cyan `#8ED0FF` (review count) · mint `#A6E9C5`, hover `#93DFB6` (main button, tick circles) · slate `#4A5B78` · border `#C9D3E0` · field border `#7D8DA6` · error `#E5532A` (borders and icons only; error words are navy).

**Type:** Cabinet Grotesk Extrabold for titles and the wordmark. General Sans for everything else. JetBrains Mono for the seconds, the days count and the weekly total.

**Never:** clouds, stickers, gradients, large images, GSAP or Motion. All motion is CSS, 200 ms or less.

## 3. Fixes to the images

| # | In the image | Build it as |
|---|---|---|
| 1 | A: the card is about 700 px wide | 480 px wide, as in the screen file |
| 2 | A, C: title, row, field and button start at slightly different points | One shared left and right edge |
| 3 | All: letters are not our fonts | Cabinet Grotesk, General Sans, JetBrains Mono |
| 4 | All: mint, pale blue and the bar's blue are slightly off | The exact values in section 2 |
| 5 | D: the bars have rounded corners and side gaps | A full-width bar with square corners |
| 6 | D: selecting "Practice" pushes "Mocks" 8 px to the right | Every item keeps the pill's padding at all times, so nothing moves |
| 7 | D: open menus overlap the bar | 8 px below the bar, lined up with the right edge of their button |
| 8 | E: the set-up has no card on phones | One white card with 20 px padding, as plan setup has on phones |
| 9 | E: the day name and its dropdown share a row | Keep the existing plan row: name above, dropdown full width |
| 10 | E: hints under the questions are missing | Keep them, as on desktop |
| 11 | B, E: "B2C" is already selected | Sample only. Nothing is selected unless we know the exam (section 6) |

Everything else matches.

---

## 4. Files

```
src/app/login/page.tsx                      login
src/app/start/page.tsx                      first set-up
src/app/(app)/layout.tsx                    the menu, for every page inside (app)
src/app/(app)/home/                         moved from src/app/home
src/app/(app)/account/page.tsx              placeholder
src/app/(app)/exams/[slug]/practice/        moved from src/app/exams/[slug]/practice
src/app/(app)/exams/[slug]/my-plan/         placeholder
src/app/(app)/exams/[slug]/mocks/           placeholder
src/app/api/auth/logout/route.ts
src/app/api/start/route.ts
src/app/dev/sign-in/route.ts                development only

src/components/login/
  LoginCard.tsx        form and "Check your email", swaps between them
  EmailLinkForm.tsx    label, field, error, button
  LinkSent.tsx         masked email, Send again, Use a different email
  SavedWork.tsx        the pale-blue "Your check is safe" row
  useEmailLink.ts      sending, errors, countdown (moved out of AccountOffer)
  login.css
src/components/start/
  FirstSetup.tsx       the three questions and the submit
  ExamChoice.tsx       two radio cards
  start.css
src/components/app-menu/
  AppMenu.tsx          server: reads the learner, renders both menus
  MenuLinks.tsx        client: marks the current item
  DesktopBar.tsx  PhoneTop.tsx  PhoneTabs.tsx
  ExamMenu.tsx  AccountMenu.tsx
  WelcomeToast.tsx
  icons.tsx            house, calendar, book, pencil, clock, chevron
  menu.css
src/lib/nextPath.ts    which address a login may return to
src/mocks/learner.ts   what the menu shows
```

Folders in brackets don't change addresses: `/home` stays `/home`.

**The rule for the other screens:** a page inside `src/app/(app)/` gets the menu. A page outside it doesn't. Screens 18, 20, 21, 22, 23, 24, 26, 27, 29 and 30 go inside. Screens 19 and 25 go outside, because they use a slim bar. Checkout (28) also goes outside.

Before writing code, read the matching pages in `node_modules/next/dist/docs/app/`: route groups, reading cookies with `cacheComponents`, and `ensureStatic`.

---

## 5. Login (`/login`)

### Page

- `AppTopBar`: back to `/` ("Home"), centre text "Log in".
- Cloud background. The card sits slightly above the middle on desktop. On phones it starts 24 px under the bar, so the on-screen keyboard doesn't cover the button.
- Title: "Log in | Readyline". Not indexed.
- Already signed in? Go straight to `next`, or `/home`.

### Card

480 px, white, 28 px radius, 1 px border, soft shadow, 36 px padding (20 px on phones). Top to bottom:

| Part | Detail |
|---|---|
| Title (`h1`) | "Log in or start free." 36 px, 30 px on phones |
| Line | "We'll email you a link. No password." 17 px slate |
| Saved work | See below. Absent when there is none |
| Email | Label "Email" above a 52 px field, 12 px radius, 1.5 px border, 17 px text. `type="email"`, `autocomplete="email"`, `inputmode="email"`, `spellcheck="false"` |
| Button | "Send me a sign-in link". Mint pill, full width, 56 px (52 px on phones) |
| Small print | "Free account. No card needed." then "Privacy" · "Terms" |

The field takes focus on load on desktop only. On phones that would open the keyboard before the learner has read the page.

### Saved-work row

Read from this device with `deriveProgress`, for every exam. Use the most recent one.

| On this device | Row says |
|---|---|
| Finished check | **"Your check is safe: 6 of 10."** "It moves into your account." |
| Check in progress | **"Your check is safe: 4 of 10 answered."** "It moves into your account." |
| A plan | **"Your check and plan are safe."** "They move into your account." |
| Nothing, or older than 30 days | No row and no gap |

The score is only shown for a finished check. Write the row before the first paint, the way `GuideOverview.tsx` does, so the card doesn't jump.

### After sending

The card's content is replaced; the card stays in place.

- Title (`h2`, takes focus): "Check your email."
- "We sent a link to a***@gmail.com. It works once, for 1 hour."
- "Send again": white pill, navy outline. For 30 seconds it looks faded, with "available in 24 s" beside it in mono.
- Link: "Use a different email". It goes back to the form with the email selected.

The times come from `emailLink.ts`. Never type them.

**When the link is opened in another tab,** this tab notices on its next focus that the learner is signed in, and moves on by itself.

### Errors and waiting

| Case | Where | Words |
|---|---|---|
| Not an email, or empty | Under the field, with the error border | "That email doesn't look right." |
| Sending | On the button, with a spinner | "Sending…" |
| Over the limit | Under the button | "Too many tries. Wait a few minutes." |
| Couldn't send | Under the button | "We couldn't send the email. Try again in a minute." |
| Offline | Pale-blue notice above the label | "You're offline. Connect to get your link." |

- Check the format on submit, never while typing. Clear the error as soon as the email becomes valid.
- Focus returns to the field after any error.
- The email stays in the field in every case.
- Offline, the button looks faded but can still be focused. Pressing it announces the notice again.
- A second press while sending does nothing.

---

## 6. First set-up (`/start`)

### Who sees it

After login, the server decides:

| The learner has | Goes to |
|---|---|
| An unanswered "Replace your saved plan?" | `/auth/replace-plan` (exists) |
| A `next` address | That address |
| Any plan | `/home`, with the welcome message if guest work just moved in |
| No plan | `/start` |

`/start` is offered once after login, never forced again. Signed out, it sends the learner to `/login?next=/start`. With a plan already saved, it goes to `/home`.

### Page

- `AppTopBar`: back to `/home` ("Home"), centre text "First set-up". No menu, so there is one thing to do.
- `h1`: "Set up your plan." 48 px, 32 px on phones.
- "Three quick questions. You can change your answers any time."
- One white card, 720 px, 36 px padding (20 px on phones). Three questions with a thin line between them.

### Question 1: "Which exam?"

- Two radio cards, side by side; stacked on phones. 16 px radius, 20 px padding.
- Exam name in semibold, then "60 questions · 105 minutes" in slate. Read both from the exam data.
- Selected: pale-blue fill, 2 px navy border, filled dot. The border is drawn inside, so the card doesn't change size.
- Real radio buttons in a `fieldset` with a `legend`. The whole card is the label. Arrow keys move between them.
- Preselected only when we know: the exam in the address (`?exam=`), or the exam of the guest's check. Otherwise nothing is selected.

### Questions 2 and 3

"When is your exam?" and "How much time do you have each day?" are the existing `DateQuestion` and `TimeQuestion`, unchanged: same hints, shortcuts, weekly total, errors, and dropdowns on phones.

`PlanSetup.tsx` holds their logic today. Move that logic into `src/components/plan/usePlanAnswers.ts` and let both screens use it. Plan setup must behave exactly as before: run its tests before and after.

Changing the exam keeps the date and times already chosen.

### Bottom

- Mint button "Make my plan". Text button "Skip for now".
- On phones both sit in a fixed white bar at the bottom, hidden while the keyboard is open.
- With no finished check for the chosen exam, one slate line above the button: "No check yet, so your plan starts with the biggest sections." The plan builder already does this.
- The time zone line, as in plan setup.

### Sending

`POST /api/start` with the exam, the answers, today's date and the check from this device. The server validates everything again, builds the plan with `createPlan` and saves it to the **account**, not the guest. Then `/home?migrated=1`, which clears this device's guest copies.

"Skip for now" goes to `/home` and saves nothing. The answers stay as a draft on this device.

| Case | Words |
|---|---|
| No exam chosen | "Choose your exam." Focus moves to the first card |
| Date and time errors | The existing messages |
| Building | "Making your plan…" with a spinner |
| Server error | "We couldn't build your plan. Try again." Answers stay |
| Session ended meanwhile | To `/login?next=/start`. The draft is still there afterwards |

Errors show together, and focus goes to the first one in reading order.

---

## 7. The menu

### Items

| Item | Address | Current when the address is |
|---|---|---|
| Home | `/home` | `/home` |
| Plan | `/exams/[slug]/my-plan` | that page |
| Guide | `/exams/[slug]/guide` | the guide and its sections |
| Practice | `/exams/[slug]/practice` | practice, its end page, reviews |
| Mocks | `/exams/[slug]/mocks` | mocks, results, look back, exam day |

`/account` selects none of them. `[slug]` is the learner's active exam. Mark the current item with `aria-current="page"`.

### Desktop bar (700 px and wider)

- Sky, full width, 64 px, sticky. Content up to 1440 px wide with 32 px sides.
- Left: "Readyline" in white, 28 px, linking to `/home`.
- Then the five items: General Sans semibold 16 px, white, 40 px tall, 16 px side padding, 4 px apart. The current one is a white pill with navy text.
- "Practice" shows the reviews due in a 24 px cyan circle with a navy number. 100 or more shows "99+". Zero shows nothing.
- Right: the exam name, then the round white initial (36 px circle inside a 44 px target).
- Below 1100 px the exam name moves into the account menu, so nothing wraps.

### Exam menu

- One exam: plain text, no arrow, not a button.
- Two exams: a button with an arrow. The menu is 300 px wide with one row per exam. The current one has a pale-blue fill and a tick.
- Choosing an exam on an exam page opens the same page for the other exam. On `/home` or `/account` the page refreshes for that exam.
- The choice is kept in a cookie, `rl_exam`.

### Account menu

- 240 px wide: the email in small slate text (long ones are cut with "…"), a line, "Account", "Log out".
- On phones and below 1100 px, a learner with two exams also gets the exam rows here, above "Account". Without this they couldn't switch on a phone.

### Phone

- Top: sky, 64 px plus the safe area. Wordmark on the left, initial on the right.
- Bottom: white, thin line above, 64 px plus the safe area, fixed. Five equal columns: a 24 px line icon above a 12 px word.
- Current item: a navy pill behind a white icon, and the word in bold navy. The others are slate.
- The review count sits on the top right of the Practice icon.
- The bar hides while the on-screen keyboard is open. Pages get matching space at the bottom, so nothing is covered.

### Log out

A real form, `POST /api/auth/logout`, so it works without JavaScript. The server deletes the session, clears the cookies and sends the learner to `/`. It refuses requests from other sites. If the request fails: "Couldn't log you out. Try again."

### Guide pages

The guide is public and prebuilt, and must stay that way for Google and for speed. Signed-in learners see the menu there too; guests see the page exactly as today. Reserve the bar's 64 px before the first paint, using the readable `rl_signed_in` cookie, so the page doesn't jump.

### Welcome message

After guest work moves in, `/home` shows a white toast: a mint tick, "Your check and plan are here.", and a close button. It shows once, for 6 seconds, and waits while hovered or focused. If only a check moved: "Your check is here."

---

## 8. Data and server

```ts
// src/mocks/learner.ts: everything the menu shows
type MenuLearner = {
  email: string;
  initial: string;                             // first letter of the email, upper case
  exams: { slug: string; shortName: string }[]; // exams with a plan, a check or paid access
  activeExam: string;                          // rl_exam if valid, else the latest plan's exam
  reviewsDue: number;                          // sample: 6 for the sample learner, 0 for everyone else
};
```

| Change | Detail |
|---|---|
| `POST /api/auth/email-link` | Also accepts `{ email, intent: "log-in", next? }`, with no plan. `save-plan` works as before |
| Guest id | Created if this device has none, so the send limit still counts per device |
| Sign-in token | Remembers `next` and no longer needs a plan |
| `/auth/callback` | Follows the table in section 6 |
| `rl_signed_in` cookie | Set and cleared with `rl_session`. Holds only "1". Scripts can read it; the server never trusts it |
| `useMockSession` | Signed in when `rl_signed_in` is set **or** the old test value says so. Pricing and the report dialog then agree with the menu |
| `src/config/storage.ts` | Add `rl_signed_in` and `rl_exam`. The privacy page lists them automatically |

**Pages inside `(app)`** check the session on the server. Signed out: `/login?next=<this page>`.

**For the team:** `/dev/sign-in?next=/home` signs in as the sample learner, Ahmed, in one step. It answers 404 in every production build. Accounts live in memory, so a server restart logs everyone out; this link is the quick way back.

### Safety

- `next` may only be a path on our own site. `nextPath()` accepts the signed-in addresses and the guide, and rejects everything else: full addresses, `//`, backslashes, encoded tricks, `/api`, `/auth`. A rejected value becomes `/home`.
- New and known emails get the same answer, status and wording.
- Limits: 5 sends an hour per email and per device (exists), plus 30 an hour per network address (proposal).
- Emails appear in logs only masked. No token appears in a log outside development.
- Signed-in pages and answers are sent with `Cache-Control: no-store`.

---

## 9. Motion and micro-interactions

CSS only. Easing is `var(--ease-out)`. With reduced motion, everything is instant and the spinner becomes the word alone.

| Element | What happens | Time |
|---|---|---|
| Login card, first view | Fades in and rises 8 px. Once, and never delays typing | 200 ms |
| Email field, focus | Border goes from grey to navy. Its width is drawn inside, so nothing moves | 120 ms |
| Mint button | Hover: `#93DFB6`. Press: shrinks to 98% | 120 / 100 ms |
| Button, sending | Words fade to spinner and "Sending…". The button keeps its size | 150 ms |
| Error | Appears at once. The icon grows from 80%. No shake | 120 ms |
| Error cleared | Fades out; the border returns to navy | 120 ms |
| Form to "Check your email." | Old content fades out, new fades in and rises 6 px. The card's height eases | 200 ms |
| Seconds | The number swaps with no animation and a fixed width, so the line doesn't wobble | none |
| "Send again" ready | Fades from 40% to full; the seconds fade out | 150 ms |
| "Send again" pressed | Spinner in the button, then the countdown starts again | 150 ms |
| Offline notice | Opens from zero height | 180 ms |
| Exam card | Hover: border darkens. Choose: fill and border change; the dot grows from 50% | 120 ms |
| Day buttons, shortcuts, notes | The existing plan setup motion | unchanged |
| "No check yet" line | Opens or closes when the exam changes | 180 ms |
| Menu item, hover | The bar's blue darkens behind it: navy at 20% | 120 ms |
| Menu item, selected | The white pill fades in and grows from 92%, at once on press, before the page arrives | 160 ms |
| Phone tab, press | Icon shrinks to 92%. The navy pill grows out from its centre | 100 / 160 ms |
| Exam and account menus | Fade and grow from 97%, from the corner nearest their button. Closing is quicker | 140 / 100 ms |
| Menu arrow | Turns 180° | 140 ms |
| Menu row | Pale-blue fill on hover and keyboard focus | 80 ms |
| Review count changes | The number swaps and the circle grows to 112% and back | 200 ms |
| Welcome toast | Fades in and rises 12 px. On close, fades out | 180 / 140 ms |
| Link underlines | 1 to 2 px on hover | 100 ms |

Press effects show only for the item pressed. Touch screens get no hover effects.

---

## 10. Keyboard and accessibility

- **Skip link** "Skip to content" is the first stop on every signed-in page.
- **Landmarks:** the bar is a `header` with `nav aria-label="Main"`. Only the visible menu (bar or tabs) is exposed to screen readers.
- **Menus:** Base UI Menu. Enter, Space or ↓ opens; arrows move; Esc closes and returns focus to the button; typing a letter jumps to a row.
- **Names:** the initial is "Account menu, ahmed@gmail.com". The count reads "Practice, 6 reviews due".
- **Focus ring:** 2 px, 2 px gap. Navy on light surfaces. **White on the sky bar,** because navy on sky is only 2.4:1.
- **Contrast, checked:** white on sky 5.75 · navy on cyan 8.2 · slate on white 6.9 · navy on mint 9.7. The hover darkens the blue because lightening it would drop white text to 4.2.
- **Announcements:** "We sent a link to a***@gmail.com.", "Send again is available.", each error, the toast. The seconds are never read out.
- The email field is linked to its error with `aria-describedby` and `aria-invalid`.
- Every target is at least 44 px, including the two small links.
- Works at 200% zoom: the desktop bar becomes the phone menu.

## 11. Sizes and special cases

| Width | Menu | Login | Set-up |
|---|---|---|---|
| Up to 699 px | Top bar and bottom tabs | Card fills the width, 16 px sides | Exam cards stacked, dropdowns, fixed bottom bar |
| 700 to 1099 px | Bar without the exam name | 480 px card | As desktop |
| 1100 px and up | Full bar | 480 px card | 720 px card |

- **320 px wide:** the five tab words must fit without cutting.
- **Without JavaScript:** login sends through a server action, set-up posts through a form, menu links work, and the account button is a link to `/account`.
- **Storage blocked:** no saved-work row and no draft. Everything else works.
- **Printing** hides the menu, for the gap report (27).

---

## 12. Changes to existing files

Keep each one small.

| File | Change |
|---|---|
| `src/components/hero/Nav.tsx` | Add "Log in" (`/login`) after "Pricing", in the bar and the phone menu |
| `src/components/plan-preview/AccountOffer.tsx` | Use `useEmailLink`. Looks and behaves the same |
| `src/components/plan/PlanSetup.tsx` | Use `usePlanAnswers`. Looks and behaves the same |
| `src/app/auth/link-expired/page.tsx` | "Ask for a new one." with a button "Get a new link" to `/login`, instead of sending the learner to the exams |
| `src/mocks/auth.ts`, `src/mocks/session.ts` | As in section 8 |
| `src/config/storage.ts` | Two new entries |
| `docs/screens/SIGNED-IN.md` | The `(app)` folder rule and `/dev/sign-in` |

**Left alone:** the email forms in the pricing dialog and at the end of guide sections. They still send nothing and say so. See decision 5.

---

## 13. Build order

1. Move plan and email logic into their two hooks → existing tests still pass.
2. Server: `log-in` links, `next`, log-out, `/dev/sign-in` → unit tests.
3. The menu, the `(app)` folder and the placeholders → every item opens a page. **Can be merged on its own, so the team gets the menu early.**
4. Login page and its states → matches A, C and E.
5. First set-up → matches B and E.
6. Guide pages, the toast, small changes → nothing changes for guests.
7. Full checks at 375, 768 and 1440 px.

## 14. Tests

**Unit**
- `nextPath`: allowed addresses pass; `//evil.com`, `/\evil.com`, `%2F%2Fevil.com`, `https:`, `/api/…` and `/auth/…` become `/home`.
- A `log-in` link works without a plan, once, for one hour.
- Where the callback sends each kind of learner in section 6.
- `saveAccountPlan` stores the plan on the account and leaves other accounts alone.
- `MenuLearner`: initial, exam order, an unknown `rl_exam`, no reviews, 100 or more.
- The four saved-work rows.
- Every new cookie and storage key is listed.

**Browser**
- Guest does the check → logs in → sets up → home, with the check moved.
- Guest with a plan → logs in → home with the toast, once.
- Every state in image C, including the countdown and a different email.
- New and known emails get identical answers.
- Each menu item selects correctly and moves nothing. Compare positions.
- Switching exam on an exam page and on home, on desktop and phone.
- Log out, then Back: no signed-in page shows.
- Signed out on a signed-in page → login → back to that page.
- Guide for a guest: identical to today. Signed in: the menu, with no layout shift.
- Keyboard only, without JavaScript, reduced motion, 200% zoom, 320 px, and an axe scan.

**Existing suites:** all must still pass, above all plan setup, plan preview, pricing, report and guide.

## 15. Done when

- [ ] Matches the five images, with the fixes in section 3
- [ ] A guest's check and plan survive logging in
- [ ] The page never reveals whether an email has an account
- [ ] Every menu item opens a page, and the current one is marked for eyes and screen readers
- [ ] A new page inside `(app)` gets the menu with no extra code
- [ ] Nothing jumps: layout shift under 0.1 on login, set-up, home and guide
- [ ] Guide, plan setup, plan preview, pricing and landing look the same for guests, apart from "Log in"
- [ ] Unit tests, lint, types, build and browser suites pass

---

## 16. When done: Asset Request

**A. Images to generate: none.** Everything here is text, colour and small icons.

**Drawn in code,** in the site's line style (24 px, 2 px stroke, round ends): house, calendar, open book, pencil, clock, down arrow. The tick, circled "!", cloud-off, close and spinner exist already.

**Wordmark:** "Readyline" set in Cabinet Grotesk, as on the landing page. Not an image.

**B. Optional images: none.** An illustration here would only slow the learner down.

**C. Decisions to confirm**

1. **New words:** "Set up your plan." · "Three quick questions. You can change your answers any time." · "Choose your exam." · "Making your plan…" · "No check yet, so your plan starts with the biggest sections." · "Your check is here." · the two extra saved-work rows · "Couldn't log you out. Try again."
2. **"Log in" on the landing page.** It adds a link to an approved section. Without it, nobody can find the login.
3. **A plan without a check.** Guests must finish the check before making a plan. Here, a new learner can skip it and still get a plan, based on section size.
4. **30 sends an hour per network address.** A proposal, to stop abuse.
5. **The two unfinished email forms** (pricing dialog, end of guide sections). They could use the same working form. A small follow-up, not part of this screen.
6. **Email scanners.** Some company mail systems open links before the person does, which would use up a one-time link. The fix is a "Continue" button on the page the link opens. Decide when the email service is chosen.
