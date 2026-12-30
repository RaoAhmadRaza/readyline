# Product spec: Salesforce practice-exam portal

Draft, 16 December 2026. This describes what we are building and how every part behaves. It contains no code. Market evidence is in `salesforce-portal-report.html` and `salesforce-portal-features.csv`.

## 1. The crux

**The portal tells a learner whether they are ready for the exam, and what to fix if they are not.**

Other portals mostly sell questions. A learner finishes 300 of them and still does not know whether to book. We sell the answer to that question. The practice questions are how we get there.

Everything follows one loop:

> Check → find weak sections → plan → study and drill → clear misses → full mock → ready, or not yet

Only 2 of the 90 exam portals we compared list every stage of this loop. No feature is added unless it makes one of these stages better, or makes people trust the result.

**Who it is for:** a working person with an exam date, limited evenings and a $200 exam fee at risk.

**Three promises**

1. Every question is original, explained and linked to an official source.
2. We always say what to do next.
3. We say "not yet" when it is true, even to someone who has paid.

## 2. The rules behind the result

These numbers are the product. They are public, on the method page.

### Exam settings

| | B2C Commerce Developer | Agentforce Sales Consultant |
|---|---|---|
| Mock length | 60 questions, 105 minutes | 60 questions, 105 minutes |
| Pass mark | 65%, so 39 of 60 | 73%, so 44 of 60 |
| Our ready line (+10 points) | 75%, so 45 of 60 | 83%, so 50 of 60 |
| Questions per section | Setup 7, Working with a site 7, Data management 14, Application development 32 | Sales lifecycle 12, Consulting and implementation strategies 15, Practical application 14, Data management 11, Predictive and generative AI 8 |

Exam facts must be rechecked against the official guide before launch, then on a schedule.

### Points at risk

This ranks weak sections by what they cost in the real exam, not by lowest percentage.

> Points at risk = questions this section has in the exam × share of answers the learner gets wrong

Example for B2C: 70% right in Application development loses about 10 questions (32 × 30%). 40% right in Setup loses about 4 (7 × 60%). Application development comes first, although its percentage is higher.

After only 10 questions this is an early estimate, and the screen says so. It updates with every answer.

### Missed questions

- A missed question returns after 1 day, then 3 days, then 7 days.
- Right answer: it moves to the next gap. Right at 7 days: it leaves the list.
- Wrong answer: it goes back to 1 day.
- A right answer marked "not sure" also comes back once (added with confidence ratings).
- Missing a day only moves the date. There are no penalties and no guilt messages.

### Ready, or not yet

"Ready" needs all four:

1. Two mocks in a row at or above the ready line.
2. Both mocks made of questions the learner has never seen.
3. No section under 60%, counted over those two mocks together. One mock has only 7 Setup questions, too few to judge alone.
4. The second mock is less than 14 days old (our suggestion).

"Not yet" always shows which rule failed, by how much, and one next step. The words "you will pass" never appear. The four numbers are our starting point and change only when real exam results justify it, with a note in the update log.

### How many questions we need

A mock counts only if its questions are unseen, so mock questions are kept apart and never used in practice.

| Pool | Questions for one exam |
|---|---|
| Three mocks of 60, kept apart | 180 |
| The 10-question check, two versions | 20 |
| Practice, weighted by section | 200 |
| **Launch total** | **400** |

With three mocks, a learner can fail one and still show two good results in a row. If they fail the second or two in total, they need fresh mocks, so adding mocks is the first content job after launch. 400 is our suggestion, not a market rule.

## 3. The learner's path, screen by screen

### Step 1. Exam page: answer question 1

- Question 1 is visible near the top. No account, email or pop-up.
- Tapping an answer selects it. "Check answer" shows right or wrong, the reason for every option and the source.
- Then one button: "Take the 10-question check".
- Below: exam facts, section weights, how we make questions, price, common questions, last checked date.
- Old exam names lead here too, because people still search for them.

### Step 2. The 10-question check

- Covers every section: B2C uses 1 Setup, 1 Working with a site, 3 Data management, 5 Application development.
- Reasons appear after each answer. No timer.
- An "I don't know" button, so guesses do not distort the result.
- Can be closed and continued on the same device without an account.

### Step 3. Points at risk

- One plain sentence first: "You got 6 of 10. Application development is costing you the most. Start there."
- Then the sections, ranked by points at risk, each with its exam weight.
- A note that ten questions give an early estimate.
- The score is never hidden behind an email form.

### Step 4. Plan and account

- Two questions: exam date, and time available on each weekday. "No date yet" is a valid answer.
- The result is a day-by-day plan: weak sections first, reviews on their dates, mocks in the final two weeks, or up to two days sooner if they don't fit.
- If there is too little time, it says so and offers the best partial plan or a later date.
- Creating a free account saves the plan. Guest answers move into it.
- The plan adapts after missed days. It can be added to the learner's calendar.

### Step 5. Study and drill

- The section guide: short pages by topic, each ending in a quick check.
- Practice by section or topic, in sets of 10, 20 or 30.
- Every miss links to the exact part of the guide that explains it.

### Step 6. Reviews

- "6 reviews due today" is the first thing on the home screen when reviews exist.
- One session mixes due questions from all sections.

### Step 7. Full mock (paid)

- Start screen states the rules: 60 questions, 105 minutes, no hints, clock does not pause.
- Same conditions as the exam, as far as public information allows.

### Step 8. The verdict

- Score against the pass mark and the ready line, then sections, then ready or not yet, then one next step.
- "Ready" leads to booking advice and a light plan until exam day.
- After the exam we ask for the outcome. This is optional, and it is how we learn whether our rule works.

## 4. Every screen and what it does

### Practice question

- Single answer, or several answers with "Choose 2" stated and enforced.
- Cross out options, flag, save, report.
- Keys: 1–6 select, Enter confirms, F flags, arrow keys move.
- After checking: correct answer, one reason per option, source link, date checked, and "easy to mix up" when useful.
- Right and wrong use an icon and a word as well as colour.
- Selection appears instantly and saves in the background. If saving fails, the answer is kept and the learner is told.
- Cannot show an explanation before the learner answers.

### Timed mock

- Clock with warnings at 30 and 5 minutes, which can be hidden.
- Grid of 60 showing answered, blank and flagged.
- Before submitting: "You have 3 blank and 5 flagged questions", with a link to each.
- The clock runs on our server. A refresh, crash or change of device returns to the same question with the correct time left.
- When time ends, the mock submits itself with what is answered.
- Right answers are not sent to the browser until the mock is submitted.
- Extra-time option for people who have that arrangement for the real exam.

### Results

- One-sentence summary, then details.
- Section scores with weights, ranked by points at risk.
- Review all, only wrong, only flagged, or only blank.
- Time used, and slowest questions (next phase).
- Compared with the previous mock. First tries are counted apart from repeats.

### Home screen after sign-in

Answers three questions in order: What do I do today? Am I ready? What is still weak? It shows today's plan, reviews due, readiness with the four rules ticked or not, and section strength. Nothing decorative.

### Study guide

- One page per exam section, split by topic. Written by us from official documentation.
- Each topic: the idea, when to use it, what it gets confused with, a worked example, a quick check.
- Open to everyone, so it also brings visitors from search.

### B2C code practice

- **Launch: code reading.** A short snippet, and a question about what it does, what is wrong or which line to change.
- **Next: code drills.** A task, an editor, a list of requirements that tick off when met, hints in steps, then a model answer with reasons.
- Drills check code by rules, in our own safe environment. They do not run a real Commerce site. We must say that clearly.

### Price and checkout

- One panel, one price, one payment, 12 months, no renewal.
- Free and paid are listed side by side. Tax and total appear before payment.
- Access opens only after the payment provider confirms the payment.
- Receipt with company details, for people whose employer pays.

### Account

- Exam date, study days, reminders, text size, time zone.
- Download my data, delete my account, receipts, refund request.

### Trust pages

- **How we make questions:** who writes, who checks, what they check, what we never do.
- **Corrections:** every fixed question, what was wrong and when it was fixed.
- **Updates:** what changed after each Salesforce release.
- **Refunds:** one short page in plain words.

## 5. The part learners never see

Without this the content goes stale and the verdict loses its meaning.

**Writing a question.** Each one has: exam, section, topic, type, text, options, right answers, a reason for every option, source link, author, checker, date checked, version, pool (practice, check or mock) and status.

**Status path:** draft → checked by an expert → checked by a second person → published → due for recheck → retired. Nothing is published with one pair of eyes.

**Automatic checks before publishing**

- Every option has a reason, and a source is present.
- Right answers are spread evenly across positions. Always choosing one letter must fail.
- The right answer is not usually the longest.
- No near-copy of another question in our bank.

**After publishing,** we watch for questions nearly everyone gets right or wrong, and questions strong learners miss. Those go back for checking.

**Reports.** A learner's report goes to a list, gets a reply, and if correct leads to a fix, a public note and a fair rescore for those affected.

**Release watch.** A calendar of Salesforce releases and exam changes, and the questions each one touches.

**Support tools:** find a learner, see their purchase, extend access, refund.

**Original means original.** Nobody may submit questions remembered from a real exam. Authors confirm this in writing. If one gets in, it is removed.

## 6. Free and paid

| | Guest | Free account | Paid, one exam |
|---|---|---|---|
| Question 1 and 10-question check | Yes | Yes | Yes |
| Points at risk | Yes | Yes | Yes |
| Section guide | Yes | Yes | Yes |
| Dated plan | Preview | Yes | Yes |
| Practice questions | No | 10 a day from a smaller set | All |
| Reviews of missed questions | No | Yes | Yes |
| Code reading | No | Samples | All |
| Full mocks and the ready verdict | No | Preview | Yes |

Suggested price: $19–29 once, 12 months, no renewal. The split and the price are proposals until you confirm them.

## 7. What works across the whole site

- **Phone first for practice.** Answers sit within thumb reach. Mocks work on phones, with advice to use a computer.
- **Speed.** Next question is ready before it is needed. Public pages are prebuilt.
- **Accessibility.** Full use by keyboard and screen reader, clear focus, readable contrast, reduced motion respected.
- **Motion with a purpose.** Answer marked, bar fills, score counts up, next step appears. Under two seconds, and it can be skipped.
- **Privacy.** We collect only what the product needs. No advertising trackers.
- **Safety.** Learners can read only their own data. Rate limits protect the question bank from copying.
- **Messages.** Only useful ones: reviews due, exam in 7 days, access ending. Each can be turned off.

## 8. Ideas worth taking from single sites

The audit also recorded 452 one-off ideas. These fit our loop. The rest are duplicates of features below, tied to another business, or sales tricks.

| Area | Launch | Next |
|---|---|---|
| Questions | "I don't know" button, "easy to mix up" note, reference code per question, "choose before reveal" | Memory tip, partial credit shown for learning only, study help after two misses on one topic |
| Mock | Blank-answer warning, jump to blank questions, optional hidden clock | Fresh mock when questions change |
| Results | One-sentence result, points lost table, ready line above the pass line, small-sample warning | "What if I fix this section?" |
| Plan | Exam date setting, "continue studying" card | Calendar file, review forecast, paste your official score report after a fail |
| Trust | Corrections log, honest "not for you" section, no-pass-promise statement, warning page about dumps | Exam change calendar, system status page |
| Buying | Tax and total before payment, invoice, refund request button | Gift a plan, regional price |
| After the exam | Ask for the result | Maintenance deadlines, what to take next |

## 9. All 116 named features, one by one

"Sites" is how many of the 90 portals have the feature.

| Decision | Features | Meaning |
|---|---|---|
| Launch | 51 | In the first public version |
| Next | 20 | Right after launch, once the loop works |
| Later | 34 | Only if learners or companies ask |
| No | 11 | Left out on purpose |

The audit report put the check, study plan, spaced review, dashboard, section guide, keyboard keys, named reviewer, update log and code reading in "build next". They move to launch here, because the landing page promises the full loop and a verdict people can trust.

### Access and pricing

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Practice without an account | 57 | Launch | Question 1 and the 10-question check |
| Free sample questions | 56 | Launch | The first question, the check and a small daily practice allowance |
| One-time purchase | 56 | Launch | One payment per exam, 12 months |
| Refund or money-back policy | 49 | Launch | Plain rule beside the buy button |
| Free account tier | 30 | Launch | Saves progress; no card needed |
| States no auto-renewal | 17 | Launch | Said on the price panel and the receipt |
| Bundles (exam+guide, multi-format) | 35 | Later | Only once there are two exams to bundle |
| Coupons or public discounts | 30 | Later | Private codes for partners and students. No permanent "sale" |
| All-exams pass | 29 | Later | Makes sense from about four exams |
| Sells exam vouchers | 4 | Later | Check the reseller rules first |
| Subscription | 30 | No | One payment is the promise. Reconsider only with many exams |
| Pass guarantee | 25 | No | Replaced by a plain refund rule. Guarantees hide small print |
| Full-length mock free | 17 | No | Mocks are the paid part. A preview shows what the mock looks like |
| Lifetime access | 15 | No | 12 months. Exams change, so lifetime is a promise we cannot keep well |
| Free trial of paid plan | 10 | No | The free tier already does this job |

### Exam engine

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Timed mock exam | 55 | Launch | 60 questions, 105 minutes |
| Practice mode with instant feedback | 49 | Launch | Feedback after each answer |
| Drills by topic or domain | 39 | Launch | By exam section, then by topic |
| Unlimited retakes | 37 | Launch | Practice is unlimited. A repeated mock is marked "seen before" |
| User picks study vs exam mode | 36 | Launch | Two clear buttons |
| Flag for review | 26 | Launch | In practice and mock |
| Question grid or navigator | 25 | Launch | Shows answered, blank and flagged |
| Questions weighted to official outline | 21 | Launch | Exact split per exam |
| Randomized questions or options | 21 | Launch | Answer order changes; position is balanced |
| Pause and resume | 19 | Launch | Practice pauses. A mock survives a lost connection, but its clock keeps running |
| User picks question count | 17 | Launch | 10, 20 or 30 |
| Keyboard shortcuts | 14 | Launch | Number keys, Enter, F to flag |
| Strike out options | 3 | Launch | Cross out answers you have ruled out |
| Difficulty levels | 10 | Next | Set from real answer data, not guessed |
| Confidence rating per answer | 3 | Next | Sure / not sure. Finds lucky guesses |
| Custom quiz builder | 13 | Later | Filters by section, topic, missed, flagged |

### Question types

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Scenario-based questions | 31 | Launch | The main question style |
| Multiple-response questions | 27 | Launch | States how many to choose |
| Code-reading questions | 7 | Launch | Read a snippet, choose what it does. Cheap and fits 53% of the B2C exam |
| Hands-on labs or coding exercises | 20 | Next | Code drills for B2C |
| Drag-drop, matching or ordering | 8 | Later | Only if the real exam uses them |
| Case studies | 1 | Later | One long scenario with several questions |

### Explanations

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Explains correct answer | 69 | Launch | Always |
| Explains every wrong option | 39 | Launch | Always, one reason per option |
| Names a source for each question | 26 | Launch | Link to the official documentation page |
| Report a bad question | 22 | Launch | With a reply and a public correction |
| Screenshots or diagrams in explanations | 6 | Next | Where a picture explains faster. Our own diagrams |
| Comments or discussion per question | 9 | Later | Only with moderation. Reporting comes first |
| Community answer voting | 7 | No | A right answer is checked by an expert, not voted on |

### Results and analytics

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Review or retry only mistakes | 41 | Launch | The missed list |
| Score by domain | 35 | Launch | With the section weight beside it |
| Score against pass mark | 34 | Launch | 39 of 60 for B2C, 44 of 60 for Sales |
| Weak-topic identification | 26 | Launch | Ranked by exam points lost |
| Progress dashboard | 23 | Launch | Simple first version: readiness, sections, reviews due |
| Attempt history | 23 | Launch | Every check and mock, with dates |
| Readiness score or prediction | 17 | Launch | A rule we publish, not a magic percentage |
| Time-per-question analytics | 6 | Next | Shows where time is lost in a mock |
| Percentile or peer comparison | 3 | Later | Only with enough real learners |

### Adaptive learning

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Recommends a next study step after a miss | 17 | Launch | Always one clear next step |
| Generated study plan | 17 | Launch | From exam date and free time |
| Spaced repetition | 12 | Launch | 1, 3 and 7 days |
| Bookmarks or saved questions | 9 | Launch | Save button on every question |
| Diagnostic assessment | 8 | Launch | The 10-question check |
| Personal notes | 7 | Next | On questions and guide pages |
| Adaptive question selection | 6 | Next | Weak sections first, then unseen, then older misses |

### AI

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| AI tutor or chat | 18 | Later | Answers only from our checked explanations and sources |
| AI explanations | 9 | No | Explanations are written and checked by people |
| AI-generated questions or study sets | 6 | No | Never published without an expert checking every one |

### Study content

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Exam facts page (cost, format, pass mark) | 48 | Launch | Part of the exam page |
| Study guide | 43 | Launch | One page per exam section, so every miss has somewhere to go |
| Blog or articles | 48 | Next | Answers to real search questions |
| Certification path or roadmap | 26 | Next | Which exam before which |
| Flashcards | 19 | Next | Terms and easy-to-mix-up pairs |
| Cheat sheets or printable notes | 13 | Next | One page per section, print-friendly |
| Glossary | 8 | Next | Short definitions, linked from questions |
| Video lessons | 32 | Later | Expensive to make and to keep up to date |
| Live classes or bootcamp | 12 | Later | A separate business |
| Interview prep | 11 | Later | After the exam product works |
| Projects or portfolio work | 8 | Later | After code drills |
| Completion certificate | 10 | No | Could be mistaken for a real Salesforce certificate. A plain result page can be shared instead |

### Engagement

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Email or push reminders | 10 | Next | Reviews due and exam date. Off by one click |
| Share results | 9 | Next | A private link the learner chooses to share |
| Question of the day | 5 | Next | Page and optional email |
| Forum, Slack, Discord or group | 24 | Later | Needs daily moderation, and leaked exam questions are a risk |
| Referral or affiliate program | 13 | Later | After people recommend us without one |
| Games or live multiplayer | 11 | Later | Only if learners ask |
| XP, points or badges | 10 | Later | Section mastered and ready badge only |
| Streaks | 8 | Later | Days studied this week. Never guilt |
| Leaderboard | 7 | Later | Teams only, and only if they ask |

### Trust signals

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Visible last-updated date | 59 | Launch | On every exam page, guide and question |
| Handles old and new credential names | 37 | Launch | Old names lead to the right page |
| Not affiliated with Salesforce notice | 35 | Launch | Footer, checkout and exam pages |
| States questions are original | 34 | Launch | With our page on how they are made |
| Named authors or reviewers | 30 | Launch | Name, credentials, what they checked |
| Explains how questions are made | 18 | Launch | Public method page |
| Update log or release notes | 10 | Launch | What changed and when |
| Testimonials or reviews | 47 | Next | Real, with permission. None until we have them |
| Published learner counts | 46 | Later | Live numbers we can prove, or none |

### Support and growth

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Landing page per credential | 55 | Launch | The exam page |
| FAQ or help center | 51 | Launch | Short, on the pages where questions come up |
| Email lead capture | 32 | Next | Optional. Never blocks a score |
| Free tools (calculators, planners) | 10 | Next | Pass-score calculator and study planner |
| Catalog search or filters | 57 | Later | Needs more than a few exams |
| Live chat | 13 | Later | Email support with a stated reply time first |
| Competitor comparison pages | 9 | Later | Fair, dated and checked |
| Ask an instructor or expert | 8 | Later | Paid extra, if the expert has time |

### Teams and business

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Team or company plan | 33 | Later | Buy seats, invite people |
| Team progress reports | 11 | Later | Readiness only. The learner sees what the manager sees |
| API or embeddable widget | 8 | Later | One question on other people's blogs |
| Assign exams to members | 7 | Later | With a due date |
| SSO, LMS or SCORM | 5 | Later | Only for a paying company |

### Platform and delivery

| Feature | Sites | Decision | How we do it, or why not |
|---|---|---|---|
| Cross-device sync | 10 | Launch | Comes with the account |
| Accessibility options | 8 | Launch | Keyboard, screen reader, text size, extra-time mock |
| Dark mode | 18 | Next | Colours are planned for it from the start |
| Export or import progress | 4 | Next | Download or delete your data |
| Multiple languages | 16 | Later | Only with an expert reviewer per language |
| Native mobile app | 15 | Later | The site works well on phones first |
| Offline use or PWA | 11 | Later | Practice on the move, never mocks |
| Audio or voice mode | 5 | Later | Listen to questions |
| PDF download | 22 | No | Copying the question bank as a PDF is the dump-store model. Printing your own results is allowed |
| Desktop simulator | 15 | No | Old-fashioned, hard to update, easy to copy |

## 10. Build order

Each stage must work before the next begins.

| Stage | What gets built | Done when |
|---|---|---|
| 1. Content base | Question format, editor, checking steps, first 60 checked questions | An expert can write, check and publish a question |
| 2. Practice | Question screen, explanations, save, report | It feels instant on a phone, and works by keyboard |
| 3. Check and points at risk | 10-question check, ranked sections | A guest finishes it without help |
| 4. Account, plan, reviews | Sign-in, plan, 1/3/7-day reviews, home screen | Guest progress survives sign-up |
| 5. Mock and verdict | Timed mock, results, ready rule | A refresh or lost connection never loses an answer |
| 6. Public site | Home, exam page, guide, trust pages | Opens fast and is easy to find in search |
| 7. Payment | Checkout, access, receipt, refund | A test purchase and refund both work |
| 8. Private test | 10–20 real learners | Serious question errors are fixed |
| 9. Launch | Full bank of about 400 questions | Every question checked twice |

Question writing runs beside every stage. It will probably take longer than the software.

## 11. How we know it works

- Guests who finish the 10-question check
- Learners who return the next day
- Missed questions that get cleared
- Reported errors per 100 questions, and how fast they are fixed
- Learners who told us their result: how many "ready" passed, and how many "not yet" failed

The last one matters most. We publish it only when enough people have answered, with the number of answers beside it.

## 12. Decisions still needed

1. First exam. Suggested: B2C Commerce Developer, because we found no confirmed B2C coding exercise on any site.
2. Who writes and who checks the questions.
3. Price, and the free and paid split.
4. Refund rule. Suggested: 14 days, if fewer than two mocks were started.
5. Payment provider, which depends on the country of the business.
6. Brand name, without "Salesforce" in it.
7. A lawyer's view on naming the exams, and on the notice that we are not affiliated.
