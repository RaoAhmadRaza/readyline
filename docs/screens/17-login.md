# 17. Login, first set-up and signed-in menu

**Job:** get a learner in without a password, keep everything they did as a guest, and give every signed-in screen the same menu.

**URL:** `/login`, `/start` · **Who:** lead, built first
**Arrives from:** "Log in" in the site header, the account offer on the plan preview (8), a signed-in page opened while logged out.
**Goes to:** `/start` the first time, then home (30). If the learner was sent here from another page, back to that page.

## A. Login (`/login`)

One white card, 480 px, centred on cloud.

1. Title: "Log in or start free." One form does both.
2. Line: "We'll email you a link. No password."
3. **Email** field, then the mint button "Send me a sign-in link".
4. Small line: "Free account. No card needed." with links to Privacy and Terms.
5. If this device has guest work, a pale blue row above the form: "Your check is safe: 6 of 10. It moves into your account."

**After sending**, the card changes to: "Check your email." · "We sent a link to a***@gmail.com. It works once, for 1 hour." · "Send again" (available after 30 seconds, with a plain count) · "Use a different email". The times come from `src/lib/emailLink.ts`. Reuse the wording and logic of the account offer (`src/components/plan-preview/AccountOffer.tsx`).

## B. First set-up (`/start`)

Only when something is missing. A learner who already made a plan as a guest skips straight to home with the toast "Your check and plan are here."

1. **Which exam?** Two cards, one choice.
2. **When is your exam?** The date question from plan setup (7), with "No date yet".
3. **How much time do you have each day?** The weekday question from plan setup.
4. Mint button "Make my plan". Text button "Skip for now".

Reuse the parts from `src/components/plan/`. Don't rebuild them.

## C. Signed-in menu

- **Desktop:** a sky bar, 64 px. Logo on the left. Then Home, Plan, Guide, Practice, Mocks. On the right, the exam name (a menu if the learner has two exams) and a round initial that opens Account and Log out.
- **Phone:** the logo and initial on top; a bottom bar with five items, icon and word: Home, Plan, Guide, Practice, Mocks. At least 56 px tall, above the safe area.
- The current item is a white pill with navy text, and has `aria-current="page"`.
- A number on Practice shows reviews due, for example 6. It is navy on cyan, never red.
- **Hidden** while answering a practice set (19) and during a mock (25). Those screens use a slim top bar.

## States

| State | What shows |
|---|---|
| Email not valid | "That email doesn't look right." |
| Sending | "Sending…" on the button; a second press does nothing |
| Too many tries | "Too many tries. Wait a few minutes." |
| Email couldn't be sent | "We couldn't send the email. Try again in a minute." |
| Link opened in the browser that asked for it | Logs in at once |
| Link opened in another browser, app or by a mail scanner | `/auth/confirm`: "Is this you?", the full email address and a "Continue" button. The link is used up only when it is pressed |
| Link expired or used | The existing `/auth/link-expired` page |
| Account already has a plan, and so does this device | The existing `/auth/replace-plan` page |
| Offline | "You're offline. Connect to get your link." The email stays typed |

The page never says whether an email already has an account.

## Images to make

Login on desktop; `/start` on desktop; a states sheet (link sent, errors, guest work saved, the menu with each item selected); phone login and the phone bottom bar.

## Never

A password field, social login buttons, a newsletter tick box, "Join thousands of learners".
