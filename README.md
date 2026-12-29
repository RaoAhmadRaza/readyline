# Readyline

A practice portal for Salesforce certification exams. It tells a learner whether they are ready to book the exam and, if not, what to fix first.

The first two exams are **B2C Commerce Developer** and **Agentforce Sales Consultant**.

Status on 23 December 2026: everything a visitor can use without an account is built. Real accounts, practice, mocks, the dashboard and payment are not. Nothing is live yet.

- [Run it](#run-it)
- [What is built](#what-is-built)
- [What only looks finished](#what-only-looks-finished)
- [Decisions made](#decisions-made)
- [What comes next](#what-comes-next)
- [Still to decide](#still-to-decide)
- [Before launch](#before-launch)
- [Working on the code](#working-on-the-code)

## Run it

You need Node 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run lint` and `npx tsc --noEmit` | Code style and types |
| `npm run build` | Production build. Needs internet: it downloads a font from Google |

The browser tests in `tests/e2e/` need Playwright, which is not in `package.json`, and a running site. The top of each file shows its command. The plan preview tests need the dev server, not a production build.

No settings are needed for local work. These environment variables exist:

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The public address, used in search data and canonical links |
| `READYLINE_LAUNCH=1` | Rehearses a launch build: it fails while legal details are missing, and closes the `/dev` pages |
| `MAINTENANCE` | `{"on":true,"endsAt":"2027-01-01T10:00:00Z"}` shows the maintenance page. `endsAt` is optional |
| `MAINTENANCE_BYPASS` | A secret of at least 16 characters. The team's `readyline_bypass` cookie must match it |
| `CONTACT_PROVIDER=console`, `REPORT_STORE=memory` | Let a local production build accept contact messages and reports, for testing |
| `VOTE_RESULTS_MIN` | Votes needed before the "next exam" vote shows percentages. Default 50 |

Keep secrets in `.env.local`. It is ignored by git.

## What is built

### Landing page (`/`)

Eleven sections: hero, every option explained, code reading, see it work, four rules, home screen, full mock, trust, shop and cart, FAQ, final call to action. The dashboard and mock shown there are demos.

### Screens that need no account

| # | Screen | Address |
|---|---|---|
| 1 | Question card, used by screens 2, 4 and 10 | |
| 2 | Exam page with question 1 | `/exams/[exam]` |
| 3 | All exams | `/exams` |
| 4 | 10-question check | `/exams/[exam]/check` |
| 5 | Continue your check | Banner on the exam page |
| 6 | Points at risk | `/exams/[exam]/check/result` |
| 7 | Plan setup | `/exams/[exam]/plan` |
| 8 | Plan preview and free account offer | `/exams/[exam]/plan/preview` |
| 9 | Study guide overview | `/exams/[exam]/guide` |
| 10 | Study guide section | `/exams/[exam]/guide/[section]` |
| 11 | Pricing | `/pricing` |
| 12 | Trust pages | `/method`, `/corrections`, `/updates`, `/refunds` |
| 13 | Contact | `/contact` |
| 14 | Privacy and terms | `/privacy`, `/terms` |
| 15 | Report a question | Dialog on question cards, guide sections and `/contact` |
| 16 | Not found, error, offline, maintenance | Anywhere |

### Features worth knowing about

- **Points at risk** ranks exam sections by the marks they could cost, not by lowest percentage.
- **The study plan** is built from the exam date, free time per weekday and the check result. It says so when time is too short.
- **Answers survive** a refresh or a lost connection. They are kept on the device and sent later.
- **Answer keys stay on the server.** The browser gets the right answer only after the learner answers.
- **Reports never change anything on their own.** A person has to check them.

## What only looks finished

These work in development, but are stand-ins.

| Part | Today |
|---|---|
| Accounts, saved plans, reports | Kept in server memory and lost on restart. Supabase is not connected |
| Sign-in and contact emails | No email provider. In development the sign-in link is returned by the API instead |
| Sign-in form at the end of guide sections | Sends nothing, and says so |
| Contact messages and reports on a real server | Not accepted until an email provider and storage exist |
| Price, "400 questions", "3 mocks" | Placeholders from the plan. The questions are not written |
| `/home`, `/account`, `/account/offer`, and `practice`, `my-plan` and `mocks` under `/exams/[exam]/` | Placeholder pages |
| Login, first set-up and the signed-in menu | Built, but accounts live in memory: restarting the server logs everyone out. Without an email provider nobody can log in on a production build |
| Cart | Works, but there is no checkout |
| Check questions and guide sections | Drafts no expert has checked. The B2C guide has 15 topics; the Agentforce guide has none yet |
| Usage events | Listed in `src/config/events.ts`. Nothing is tracked yet |

## Decisions made

**Product**

- We sell the answer to "am I ready?". Practice questions are how we get there.
- A visitor answers question 1 and finishes the 10-question check without an account. We offer the account when they have a plan to save. Reporting a mistake never needs an account.
- Every question is original, with a reason for each option and an official source. We never use remembered or leaked exam questions.
- We never say "you will pass", and show no invented numbers, reviews or countdowns.
- Out on purpose: subscription, pass guarantee, lifetime access, free full mock, AI-written explanations, PDF downloads, completion certificates and community voting on answers.

**Design**

- The brand is Readyline. "Salesforce" stays out of the name, and pages carry a "not affiliated" notice.
- The accent is soft mint `#A6E9C5`. It replaced a neon green the client found too harsh. Some briefs still say `#7CF2B0`; use `#A6E9C5`.
- The landing page has one shared sky behind every section. The check, result and plan screens have none, to stay calm like an exam.
- GSAP is for the landing page only. App screens use CSS motion.

**Technical**

- Next.js App Router, React, TypeScript, Tailwind and Base UI. Planned: Supabase for data and sign-in, Vercel for hosting.
- Study guide content is MDX in `content/guide/`. The overview, the section pages and the study plan all read those files.
- Mock answers, scoring and the clock will live on the server.

## What comes next

The proposed order. Each part needs an agreed design before anyone builds it.

1. **Accounts and storage.** Connect Supabase and an email provider, and replace the in-memory stores in `src/mocks/`. Turn on row-level security for every table.
2. **Practice and reviews.** Sets of 10, 20 or 30 by section or topic, with instant feedback, flag, save and cross-out. Missed questions return after 1, 3 and 7 days.
3. **Timed mock and verdict.** 60 questions in 105 minutes on a server clock that survives a refresh, then "ready" or "not yet".
4. **Dashboard.** What do I do today, am I ready, what is still weak.
5. **Payment.** One payment per exam for 12 months, with no renewal.
6. **Private test** with 10–20 real learners, then launch.

Writing and checking about 400 questions per exam runs beside all of this, and will probably take longer than the software.

After launch: code drills, confidence ratings, notes, flashcards, reminders and dark mode. The decision on all 116 features we looked at is in [the product spec](docs/product-spec.md#9-all-116-named-features-one-by-one).

### The proposed "ready" rule

All four must be true:

1. Two mocks in a row at 10 points above the pass mark: 45 of 60 for B2C, 50 of 60 for Agentforce.
2. Both made of questions the learner has never seen.
3. No section under 60% across those two mocks.
4. The second mock is less than 14 days old.

## Still to decide

**Found while planning the next stage**

1. **What does a free learner's daily plan contain?** A typical 5-week B2C plan asks for about 730 practice questions. The bank is planned at 200, and free accounts get 10 a day. The options are to plan only what they can do, show the full plan with locked parts, or make all practice free.
2. **What happens when a paying learner runs out of mocks?** "Ready" needs two good unseen mocks in a row and only three are planned. Failing the second makes "ready" impossible until we add more.

**Business**

3. Which exam launches first. Suggested: B2C Commerce Developer.
4. Who writes the questions and who checks them.
5. The price, and what is free and paid. The site shows $24.
6. The payment provider, Stripe or Paddle. It depends on the country of the business.
7. The refund rule. The site shows 14 days, if fewer than two mocks were started.
8. Who receives question reports, and how long we keep them.

**Smaller**

9. Real former exam names, so old links can redirect.
10. Whether to add an offline page for addresses the learner has not opened before.
11. Whether to use line drawings on the error pages.

## Before launch

- [ ] Real support email in `src/config/support.ts`, `src/config/site.ts` and `src/data/faq.ts`
- [ ] Company name, address and the other empty values in `src/config/legal.ts`, and a lawyer's review
- [ ] Question authors in `src/config/authors.ts`
- [ ] Salesforce release dates in `src/config/releases.ts`
- [ ] Exam fees, prerequisites and other missing facts in `src/data/exams/`, checked against the official guides
- [ ] Every draft question and guide section checked by an expert
- [ ] Shared storage for the rate limits, which now reset on every deploy

`npm run build` warns about many of these. In development, `/dev/legal-todo` lists the open legal values.

## Working on the code

- Create a branch, open a pull request, and run the tests, lint, types and build before asking for a merge.
- Commit messages follow `feat:`, `fix:`, `docs:`, `test:`.
- This Next.js version is newer than most tutorials. Read the matching guide in `node_modules/next/dist/docs/` first.
- Keep this repository private. It holds answer keys and our competitor research.

| Where | What |
|---|---|
| `docs/product-spec.md` | The rules, every screen, and free and paid |
| `docs/sections/`, `docs/screens/` | The brief for each landing section and screen |
| `CLAUDE.md` | Working rules, stack and design process. Its status line is from the landing-page stage |
| `src/config/` | Business values such as the refund rule, ready rule and storage list |
| `src/data/`, `content/` | Exam facts, guide, trust and legal text |
| `src/mocks/` | Stand-ins for the database and sign-in, plus the draft question banks |
| `salesforce-portal-report.html`, `salesforce-portal-features.csv` | The research on 91 portals |
