# Signed-in screens: 17 to 30

Draft, 29 December 2026. These are the screens a learner uses after logging in. One file per screen. The rules in `README.md` still apply; this file adds what is new.

If two documents disagree: `docs/product-spec.md` wins, then the screen's file, then `docs/design-handover.md`, then the reference image.

## The screens

| # | Screen | URL | File | Who |
|---|---|---|---|---|
| 17 | Login, first set-up and signed-in menu | `/login`, `/start` | `17-login.md` | Lead, **first** |
| 18 | Choose practice | `/exams/[exam]/practice` | `18-practice-start.md` | Minahil |
| 19 | Practice question and explanation | `/exams/[exam]/practice/[set]` | `19-practice-question.md` | Minahil |
| 20 | End of a practice set | `/exams/[exam]/practice/[set]/done` | `20-practice-done.md` | Minahil |
| 21 | Reviews, mistakes and saved questions | `/exams/[exam]/reviews` | `21-reviews.md` | Minahil |
| 22 | My plan | `/exams/[exam]/my-plan` | `22-my-plan.md` | Minahil |
| 23 | Account and settings | `/account` | `23-account.md` | Minahil |
| 24 | Mock list and start | `/exams/[exam]/mocks` | `24-mock-start.md` | Haider |
| 25 | Taking the mock | `/exams/[exam]/mocks/[attempt]` | `25-mock-exam.md` | Haider |
| 26 | Result: ready or not yet | `/exams/[exam]/mocks/[attempt]/result` | `26-mock-result.md` | Haider |
| 27 | Look back and gap report | `…/result/questions`, `…/result/report` | `27-look-back.md` | Haider |
| 28 | Checkout, success and receipt | `/checkout`, `/checkout/done`, `/account/receipts/[id]` | `28-checkout.md` | Haider |
| 29 | Exam day and after | `/exams/[exam]/exam-day` | `29-exam-day.md` | Haider |
| 30 | Home screen | `/home` | `30-home.md` | Lead, **last** |

The addresses are proposals. Screens 17 and 30 are shared: 17 gives every screen its menu, and 30 shows results from all the others.

## The learner's path

```
Login ─► Set-up ─► Home ─► Practice / Reviews / Guide ─► Mock ─► Result ─┬─► Ready ─► Exam day
                    ▲                                                    │
                    └───────────────── Not yet: fix one thing ◄──────────┘
```

## How to build each screen

1. Read `README.md`, this file, the screen's file and `docs/design-handover.md`.
2. In your own Claude chat, attach the handover, the screen's file and `docs/readyline-landing-full.jpg`. Ask for reference image prompts for desktop, phone and the states listed under "Images to make".
3. Generate the images, attaching the landing page image each time. **Send them for approval, and don't build until they are approved.** While you wait, make the images for your next screen.
4. Give the approved images back to the same chat and ask for the full build brief.
5. Save the images in `references/screens/` as `<number>-<name>-desktop.png`, `-states.png` and `-phone.png`, and the brief in `docs/briefs/<number>-<name>.md`.
6. On a new branch named `screen-<number>-<name>`, ask Claude Code to build the page from the screen's file, the brief and the images.
7. Check it (list below), then open a pull request with screenshots at 375, 768 and 1440 px. The lead reviews it before it is merged.

## This round is frontend only

- No real login, database, email or payment. Use sample data from `src/mocks/`, one file per screen.
- Keep each screen in its own folder in `src/components/`. Prefix its CSS classes with the folder's name.
- Reuse what exists: `QuestionCard`, `ReportDialog`, `AppTopBar`, `OfflineBar`, the plan's week cards, the section bars, buttons and icons. Don't make a second version.
- Shared code has one owner. Only screen 19 changes `src/components/question/`. Only screen 17 changes the menu. For anything else shared, ask first.
- Two shared lists need one new line when you use them: `src/config/storage.ts` (anything kept in the browser) and `src/config/events.ts` (usage events). Tests check both.
- Two answers have one home. "Am I ready?" comes from `readyAnswer()` in `src/lib/ready.ts`, and a section's strength from `src/lib/strength.ts`: the latest mocks and all finished practice together. The ready rules and the mock result count mocks only. The small switch is `src/components/ready-switch/`. Use them on 18, 26 and 27; don't work the answer out again.
- The home screen shows your screen's results. When 21, 22, 26 or 29 has its own data, replace the matching sample in `src/mocks/home.ts`.
- Read numbers from `src/config/` (`ready.ts`, `reviews.ts`, `questionBank.ts`, `refunds.ts`, `pricing.ts`, `plan.ts`). Never type them into a page.
- **Right answers never reach the browser early.** In practice they arrive after the learner checks an answer. In a mock they arrive only after it is finished. Sample answers live in a server-only file, as `src/mocks/answers.ts` does.

## When something is unclear

1. Look in the screen's file, then this file, then `docs/product-spec.md`. Ask Claude Code to find the answer in the repo.
2. Ask the other developer.
3. Still unclear, and small (wording, spacing, an icon, a sample value)? Choose the simplest option, and list it in the pull request under "Choices I made".
4. Ask the lead only about: image approval, a change to shared code or another person's screen, a new package, two documents that disagree about a rule, or anything about price, legal wording or real exam content.

## The menu and login (screen 17)

- Put a signed-in page in `src/app/(app)/`. Its layout adds the menu and the offline bar, so don't add them. Your page starts with its own `<main>`. The folder name isn't part of the address.
- Call `requireAccount()` from `src/mocks/learner.ts` in the page, and add `export const instant = false` to that page file. Without that line, development shows an "uncached data" error.
- Replace the placeholder page that is already at your address: `practice`, `reviews`, `my-plan`, `mocks`, `exam-day` or `account`.
- Where an address says `[exam]`, name the folder `[slug]`, as the existing pages do. Next stops with an error if two names are mixed.
- Screens without the menu (19, 25 and 28) go outside `(app)`, in `src/app/exams/[slug]/…` or `src/app/checkout/`, and use `AppTopBar`. Screens 19 and 25 still call `requireAccount()`. Checkout doesn't: guests can open it.
- To log in while developing, open `/dev/sign-in?next=/home`. It doesn't exist in a production build. Accounts live in memory, so restarting the server logs you out.

Order: Minahil 19, 20, 18, 21, 22, 23. Haider 25, 26, 24, 27, 28, 29.

## Look

App pages are calm: cloud background, white cards, navy text, one mint button per view. No clouds, stickers, scribbles, 3D, GSAP or large images. CSS motion only, 200 ms or less. The mint is `#A6E9C5`, hover `#93DFB6`.

## The sample learner

Use the same learner on every screen, so the numbers agree. All of it is made up.

| | |
|---|---|
| Learner | Ahmed, `ahmed@gmail.com`, exam: B2C Commerce Developer |
| Exam date | Sunday 24 January 2027 |
| Study time | Mon 45, Tue 45, Wed 0, Thu 45, Fri 30, Sat 120, Sun 120 minutes |
| Today, unless the file says otherwise | Thursday 14 January 2027, 10 days before the exam |
| Free check | 6 of 10 |
| Access | Paid $25.20 on Mon 4 January 2027: $24 plus $1.20 sample tax. Ends 4 January 2028. $24 is a working price |

| Mock | Date | Score | Application development (32) | Data management (14) | Setup (7) | Working with a site (7) | Answer |
|---|---|---|---|---|---|---|---|
| 1 | Sun 10 Jan | 46 | 26 | 10 | 4 | 6 | Not yet: only one good mock |
| 2 | Sat 16 Jan | 47 | 26 | 11 | 4 | 6 | Not yet: Setup is 8 of 14 over both mocks, 57% |
| 3 | Sun 17 Jan | 50 | 27 | 11 | 6 | 6 | Ready: Setup is 10 of 14 over mocks 2 and 3, 71% |

Pass mark 39 of 60. Ready line 45 of 60.

## Checks before a pull request

- [ ] Works at 375, 768 and 1440 px, with the keyboard only, at 200% zoom and with reduced motion
- [ ] Every state in the file exists, including empty, loading, offline and error
- [ ] Right and wrong use an icon and a word, never colour alone
- [ ] Numbers match the sample learner and come from config
- [ ] No right answers in the page or network responses before they are allowed
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build` pass

## Decided

- **A free learner's day:** 10 practice questions, reviews and reading. No mocks. Paid parts are listed separately and clearly marked.

## Still to decide

These change some screens. Build the proposal and mark it, so it is easy to change.

1. **Enough questions for small sections.** 200 practice questions give Setup only 22. Proposal: at least 40 for each small section. The plan never asks for more new questions than the bank has, and fills the time with reading and reviews.
2. **More mocks.** "Ready" can need more than the three we plan. Proposal: when none are left, say so honestly and offer practice until a new one is ready.
3. **Price, payment company, and which exam opens first.**

## Second round

After these screens, each developer builds the features they proposed.

- **Haider:** Click-Path, Write code, guided screens, where your time went, notes, reminders, try-again plan.
- **Minahil:** Fix the Store, sure or not sure, word meanings and flashcards, Exam Change Radar, daily challenge.

Don't draw these in round one, not even as "coming soon".
