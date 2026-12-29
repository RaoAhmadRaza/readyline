# Build brief: home screen (screen 30)

Build `/home`: the page a learner lands on after logging in. It answers three questions in five seconds: **what do I do today, am I ready, what is still weak.**

`docs/screens/30-home.md` is the source of truth. The four images are the visual reference. Where they disagree, the screen file wins, then this brief, then the images.

| Image | File in `references/screens/` | Shows |
|---|---|---|
| A | `30-home-desktop.png` | Desktop, a normal day |
| B | `30-home-phone.png` | Phone, the same page at three scroll positions |
| C | `30-home-states.png` | First visit, done for today, free account, ready, mock running, rest day |
| D | `30-home-states-2.png` | No plan, missed day, unfinished set, exam day, day after, access ended, loading |

**The core rules**

1. **One clear next step.** At most one mint button on the page, always on the thing to do now.
2. **Home works nothing out by itself.** Dates, minutes, marks and rules come from shared functions, so home never disagrees with the plan, the reviews or the result.
3. **Calm.** No streaks, points, charts to admire, or sales banner. Missing a day never sounds like a failure.
4. **Frontend round.** Sample data only, in one server file.

When done, output an **Asset Request** (section 16). Do not generate images. Do not use stock images or outside image addresses.

---

## 1. What exists and what is missing

**Reuse**

| Need | Use |
|---|---|
| Login check, active exam, reviews due | `requireAccount`, `menuLearner` in `src/mocks/learner.ts` |
| Menu, offline bar, skip link, welcome toast | `src/app/(app)/layout.tsx` gives them. Don't add them |
| Today's tasks and dates | `plan.days` from `src/lib/planBuilder.ts` |
| Minutes per question | `PLAN_CONFIG` in `src/lib/planConfig.ts` |
| Ready rules' numbers, ready line | `src/config/ready.ts`, `readyScore` in `src/components/trustpages/logic.ts` |
| Marks at risk from the check | `pointsAtRisk` in `src/lib/pointsAtRisk.ts` |
| Task icons | `TASK_ICON` in `src/components/plan-preview/icons.tsx` |
| Tick in a mint circle | `TickIcon`, same file |
| Time left in a mock | `getAttempt`, `statusOf` in `src/mocks/mock-exam/store.ts` (Haider's pull request 4) |

**Missing today**

- `/home` is a placeholder that only says whether a plan was saved.
- Nothing works out the four ready rules. Screen 26 needs the same function.
- `/exams/[slug]/reviews` and `/exams/[slug]/exam-day` don't exist, so "Start reviews" and "Get ready for exam day" would open a 404.
- There is no small, flat version of the switch. The landing page's version is a set of large photos with a scroll story, too heavy for an app page.
- An account doesn't record whether access is free, full or ended.

This brief adds all five.

---

## 2. Look

**Colours:** navy `#032D60` (text, bars) · cloud `#F3F8FF` (page) · white (cards) · pale blue `#E3EFFF` (next task, weak row, notices, bar tracks, loading shapes) · sky `#0B5FD9` (links) · mint `#A6E9C5`, hover `#93DFB6` (main button, tick circles, READY lamp) · slate `#4A5B78` (small text) · border `#C9D3E0` · tangerine `#FF6A3D` (NOT YET lamp only).

**Type:** Cabinet Grotesk Extrabold for the main heading and card headings. General Sans for everything else. Numbers in columns and the mock's time use `tabular-nums`, so they don't wobble.

| Text | Desktop | Phone |
|---|---|---|
| Main heading (`h1`) | 48 px | 34 px |
| Card heading (`h2`) | 26 px | 24 px |
| Header line | 20 px semibold | 24 px bold, second line 17 px slate |
| Task name | 18 px semibold | 18 px semibold |
| Details, minutes, rules | 16 px | 15 px |
| Smallest text | 14 px | 13 px |

**Cards:** white, 28 px corners (24 on phones), 1 px border, 28 px padding (20 on phones), no shadow. **Rows:** 16 px corners. **Buttons:** full pills.

**Never:** clouds, stickers, gradients, photos, GSAP or Motion. All motion is CSS, 200 ms or less.

## 3. Fixes to the images

| # | In the image | Build it as |
|---|---|---|
| 1 | All: letters are not our fonts; mint, blue and page colour are slightly off | The exact fonts and values in section 2 |
| 2 | A: the page background fades from one blue to another | Flat cloud |
| 3 | A, C: "9 min" is not in line with "30 min" and "6 min" | One minutes column, right-aligned, for all rows |
| 4 | A, B: Reviews uses a clipboard. In the plan, a clipboard means a mock | The plan's own icons, so a task looks the same everywhere |
| 5 | A: Setup's bar, marks, tag and link share one tight line | The "Under 60%" tag goes under the section's name; the link stays on the right |
| 6 | A, B: "Data management", "Working with a B2C site" | The official names from the exam's data: "Data management using Business Manager", "Work with a B2C site". Long names wrap onto a second line |
| 7 | A: the 60% line runs across the gaps between rows | One short line in each bar, as on the phone, all at exactly 60% |
| 8 | A, B: the switch has a soft 3D body and glowing lamps | Flat and drawn in code: one plate, one lever, two lamps, no glow |
| 9 | C: the READY lamp is bright green | Mint with a navy edge |
| 10 | B: bolt and chart icons, rounded menu, square "Home" pill | The menu that is already built. Nothing there changes |
| 11 | C: "See what full access adds" sits inside Today | Its own quiet card under Today |
| 12 | D: the notice has a second, white edge | One pale-blue box |
| 13 | D: "How did it go?" stacks its three buttons | Side by side from 560 px, stacked on phones |
| 14 | D: the loading shapes are too dark and show two lines in the weak card | Pale blue, and the same number of rows as the real cards |

Everything else matches, including the thin line after each task icon.

---

## 4. Files

```
src/app/(app)/home/page.tsx                     replaces the placeholder
src/app/(app)/home/loading.tsx                  the loading shapes
src/app/(app)/exams/[slug]/reviews/page.tsx     placeholder, until screen 21
src/app/(app)/exams/[slug]/exam-day/page.tsx    placeholder, until screen 29

src/components/home-screen/
  HomeScreen.tsx       server: picks the cards for the learner's state
  HeaderLine.tsx       date and days to the exam
  TodayCard.tsx        heading and tasks; also first visit, done and rest day
  TaskRow.tsx          one task: next, open or done
  TaskTicks.tsx        client: draws a tick for a task finished since the last look
  ReadyCard.tsx        switch, sentence, four rules
  WeakCard.tsx         sections with bars
  LinkCard.tsx         one-line card: next mock, unfinished set, full access
  BigCard.tsx          heading, line, one action: no plan, access ended, exam day
  MockRunning.tsx      client: the time left
  DayAfter.tsx         "How did it go?"
  Notice.tsx           client: one line that can be closed
  DayWatch.tsx         client: refreshes the page after midnight or an absence; offline it waits
  logic.ts             which state, which words. Pure, no imports at runtime
  home-screen.css      classes start with .hs-
src/components/ready-switch/
  SmallSwitch.tsx      the flat switch. Screen 26 uses it too
  small-switch.css
src/lib/ready.ts       the four rules and the verdict. Pure. Screen 26 uses it too
src/lib/strength.ts    section percentages and marks at risk from mocks. Pure
src/mocks/home.ts      server only: the facts about this learner
```

`src/components/home/` is the landing page's section 6. Leave it alone; don't share code or class names with it.

Before writing code, read the matching pages in `node_modules/next/dist/docs/app/`: `loading.tsx`, `searchParams`, and pages that read cookies.

---

## 5. Layout

### Desktop, 1000 px and wider

- Content 1200 px wide, centred, 32 px sides, 40 px from the menu, 80 px at the bottom.
- Header line, then 20 px, then two columns with a 24 px gap: **left 60%** (Today, then What is still weak), **right 40%** (Am I ready?, then Next mock).
- Each column is its own stack, so a tall card on one side leaves no hole on the other.

### Phone and tablet, below 1000 px

One column, 640 px at most, 20 px sides (16 px below 360 px). Order: header line, notice, Today, unfinished set, Am I ready?, What is still weak, Next mock, full access.

The order in the HTML is the phone's order. Desktop places the cards with grid areas, and the reading order still makes sense there: Today, ready, weak, next mock.

### Header line

A plain paragraph above the cards, not a heading. On phones it breaks after the date.

| When | Words |
|---|---|
| Normal | "Thursday 14 January · 10 days to your exam" |
| One day left | "Saturday 23 January · 1 day to your exam" |
| Exam day | "Sunday 24 January · Your exam is today" |
| No exam date chosen | "Thursday 14 January · Working towards 14 February" |
| After the exam | "Monday 25 January" |
| No plan | No line: without a plan there is no date and no time zone |

"Today" is the date in the time zone saved with the plan. Without a plan, use the one the browser sends.

---

## 6. The cards

### Today

- Small label "Today", then the page's `h1`: "45 minutes today." It is the sum of the rows, never a typed number.
- Once something is done, it counts what is left: "36 minutes left today."
- One row per task:

| Part | Detail |
|---|---|
| Icon | 24 px line icon, then a thin upright line |
| Words | Name in semibold, detail under it in slate |
| Minutes | "9 min", right-aligned in its own column. On phones it joins the detail: "6 questions · 9 min" |
| End | Next task: the mint button. Other tasks: a small right arrow. Done: a tick in a mint circle |

- **The next task** is the first one not done. Pale-blue row, no border, mint button. On phones the button is full width under the words, 52 px tall.
- **The other open tasks** are white rows with a border. The whole row is one link.
- **Done tasks** keep their place, with the tick at the start instead of the icon, and no link.
- Reviews always come before new questions.

| Task | Row says | Button | Opens |
|---|---|---|---|
| Reviews | "Reviews" · "6 questions" | "Start reviews" | `/exams/[slug]/reviews` |
| Practice | "Practise" · "20 Setup questions" | "Start practice" | `/exams/[slug]/practice?section=setup&size=20` |
| Reading | "Read" · "Cartridge paths" | "Start reading" | The topic in the guide |
| Mock | "Mock 2" · "60 questions, timed" | "Go to mock 2" | `/exams/[slug]/mocks` |

### Am I ready?

- Heading, then the small switch with its sentence beside it (under it below 420 px).
- Sentence, from `ready.ts`: no mock yet, "Your first mock answers this."; then the sentences of screen 26, such as "Not yet. One good mock so far." and "Not yet. Setup is under 60%."
- Four rows with thin lines between them: the rule on the left, the proof on the right. On phones the proof goes under the rule.

| Rule | After mock 1 | After mock 2 | After mock 3 |
|---|---|---|---|
| Two mocks in a row | "Not yet · 46, one more to go" | ✓ "46, then 47" | ✓ "47, then 50" |
| Unseen questions | ✓ "0 repeated" | ✓ "0 repeated" | ✓ "0 repeated" |
| No section under 60% | "Checked after mock 2" | "Not yet · Setup 8 of 14, 57%" | ✓ "Setup 10 of 14, 71%" |
| Latest mock under 14 days old | ✓ "4 days ago" | ✓ "Today" | ✓ "Today" |

- A met rule has the tick and the hidden word "Met". The others are words only: no cross, no red.
- Link: "See your result". Until screen 26 exists it opens `/exams/[slug]/mocks`.
- Before the first mock: heading and one sentence, no switch, no rows.

### The small switch

- One SVG, 200 × 68 px: a light plate `#EEF1F6` with a border, "NOT YET" on the left, "READY" on the right, a lamp under each word, one lever between them.
- Not yet: lever leans left, left lamp tangerine, right lamp grey. Ready: lever leans right, right lamp mint, left lamp grey. Each lit lamp has a thin navy edge, because tangerine on the plate is only 2.4:1.
- It is a picture, not a control: `aria-hidden`, no pointer, no focus. The sentence beside it carries the meaning.

### What is still weak

- Heading, then one slate line saying where the numbers come from.
- Sections under 60% first, then the rest by marks at risk.
- Each row: name, bar with a line at 60%, percentage, "about 3 marks" (one is "about 1 mark").
- A section under 60% gets a pale-blue row, a small outlined tag "Under 60%", and the link "Practise Setup". The other rows are links as a whole, to practice with that section chosen.

| What we have | Line under the heading | Rows |
|---|---|---|
| One mock | "From mock 1. The line marks 60%." | Bars, percentages, marks |
| Two or more | "From mocks 2 and 3. The line marks 60%." | The last two together |
| Only the free check | "From your check. An early estimate." | Name and marks only. Two questions can't give a fair percentage |
| Nothing | "Your first practice set starts this." | None |

Practice results join this card when screens 18 to 20 save them.

### Next mock

A calendar icon, "Mock 2 · Saturday 16 January", a right arrow. The whole card opens `/exams/[slug]/mocks`. On the day itself: "Mock 2 · Today". No card when none is planned.

### Unfinished set

Only if there is one. Small label "Continue", then "Setup set, question 7 of 20" and a right arrow. It sits right under Today, because it is quicker to finish than to start something new.

### Full access

Free accounts only. One quiet white card, last on the page: "See what full access adds" and a right arrow, to `/pricing`. No price, no colour, no lock.

---

## 7. States

`logic.ts` picks **one** main state, the first that fits:

| # | State | Main heading (`h1`) | Main card also has | Other cards |
|---|---|---|---|---|
| 1 | Mock running | "Mock 2 is running." then "48:12 left." | "Go back to it" | None |
| 2 | Exam day | "Today. You've done the work." | The three exam tips. No button | None |
| 3 | After the exam, not answered | "How did it go?" | "I passed" · "Not this time" · "I haven't taken it yet", and a close button | Ready, weak |
| 4 | After the exam, question closed | "Your exam date has passed." With a target date instead: "Your target date has passed." | Link "Change my exam date" or "Choose a new date", to My plan (22) | Ready, weak |
| 5 | Access ended | "Your access ended." | "Results, reviews and the guide are still here." Link "See your results" | Ready, weak |
| 6 | No plan | "You don't have a plan yet." | "Three short questions make one." Button "Set up your plan" | Ready, weak |
| 7 | Ready | "Ready. Book your exam." | Switch, button "Get ready for exam day", the four rules | Today (no mint button), weak |
| 8 | First visit | "Start here: your first practice set." | "10 questions · 15 min", "Start practice" | Ready and weak, each with its one sentence |
| 9 | Rest day | "Nothing planned today. Enjoy it." | Link "Do 10 questions anyway" | Ready, weak, next mock |
| 10 | Done | "Done for today." | Ticked rows, then "Tomorrow: 30 minutes." or "Tomorrow: a rest day." | Ready, weak, next mock |
| 11 | Normal day | "45 minutes today." | The tasks | Ready, weak, next mock |

- **First visit** means a plan, but no practice, no mock and no reviews due from the free check. It wins over a rest day.
- **Ready** moves the ready card into the first place, so it isn't shown twice.
- **Mock running** counts down each second with the server's clock. At zero it says "Mock 2 has ended." with the button "Go to your result".
- **"I haven't taken it yet"** and the other two answers open exam day (29) with that answer chosen.
- **Free account** is not a state of its own. The same rows show, with the plan's practice cut to 10 questions a day and mocks replaced by 10 questions in the weakest section.

**On top of states 9 to 11**

- **Missed day:** a pale-blue line under the header, "We moved Tuesday's work to Saturday." with a close button. For more than one day: "We moved 3 days of work to the days ahead."
- **Unfinished set:** the card in section 6.

**Closing** a notice or "How did it go?" keeps it closed on this device: the cookie `rl_home_closed` holds its id. The server reads it, so a closed card never flashes.

**Loading:** `loading.tsx` shows the header line, two left cards and two right cards in their usual sizes. It appears only if the page takes longer than 150 ms.

**Offline:** the page stays as it is, under the existing offline bar. Opening another page offline is not part of this screen.

**Something fails:** the existing error page, `src/app/error.tsx`, with its "Try again".

---

## 8. Data

```ts
// src/mocks/home.ts: everything home knows about the learner. Supabase replaces this one file.
type HomeFacts = {
  today: string;                                   // ISO date in the learner's time zone
  exam: { slug: string; sections: Section[]; readyLine: number };
  plan: Plan | null;
  tasks: (Task & { id: string; isDone: boolean })[];
  tomorrowMinutes: number;
  mocks: MockResult[];                             // finished ones, oldest first
  runningMock: { id: string; n: number; endsAt: number; now: number } | null;
  unfinishedSet: { id: string; section: string; at: number; size: number } | null;
  moved: { id: string; from: string[]; to: string } | null;
  check: SectionResult[] | null;
  hasPractised: boolean;
  access: "free" | "full" | "ended";
};
```

| Learner | Facts |
|---|---|
| Ahmed, the sample learner | Fixed facts from `SIGNED-IN.md`: today is Thursday 14 January 2027, mock 1 done, three tasks, full access |
| Anyone else | Their real plan and check. No mocks, nothing done, free access |

- `ready.ts` takes the mocks, the exam and today, and returns the verdict, the sentence and the four rules. The ready line comes from `readyScore` in `src/components/trustpages/logic.ts`, which the Method page already uses. Never type 45.
- `strength.ts` returns each section's right, asked, percentage and marks at risk. After mock 1: Application development 26 of 32 (6 marks), Data management 10 of 14 (4), Setup 4 of 7 (3), Work with a B2C site 6 of 7 (1).
- **Seeing each state:** `/home?state=ready` and the other names, on a development server, for the sample learner only. Production ignores it.
- The page is sent with `Cache-Control: no-store`, like every signed-in page. No right answers, question texts or emails are in it.
- `src/config/storage.ts` gets two lines: the cookie `rl_home_closed` and the tab key `rl:home-done`. The privacy page lists them by itself.

---

## 9. Motion and micro-interactions

CSS only. Easing is `cubic-bezier(0.2, 0.8, 0.2, 1)`. With reduced motion everything is instant. Nothing waits for an animation: every link works from the first moment.

**Arriving**

| Element | What happens | Time |
|---|---|---|
| Cards, first view in a tab | Fade in and rise 8 px, all together. Not on later visits | 200 ms |
| Bars | Grow from the left to their value, with the cards | 200 ms |
| 60% lines | Already there. They never move, so the eye has a fixed mark | none |
| Heading and minutes | No counting up: the number is right at once | none |
| Loading shapes | Fade in after 150 ms, then stay still. No shimmer | 120 ms |
| Loading to real page | The cards fade in over the shapes' places | 160 ms |
| Small switch | Still, as the screen file asks | none |

**Today**

| Element | What happens | Time |
|---|---|---|
| Mint button | Hover: `#93DFB6`. Press: shrinks to 98% | 120 / 100 ms |
| Open row, hover | Border turns navy at 40%; the arrow moves 3 px right | 120 ms |
| Open row, press | Fill turns pale blue; the arrow returns | 80 ms |
| Back from a finished task | Its icon fades out, the mint circle grows from 60% and the tick draws itself | 200 ms |
| Next task takes over | The pale-blue fill and the button fade in on the next row, straight after the tick | 160 ms |
| Heading, "45 minutes today." to "36 minutes left today." | Old words fade out, new ones fade in | 150 ms |
| Last task done | The rows stay, the heading fades to "Done for today.", the last line fades in. No confetti | 200 ms |

**The other cards**

| Element | What happens | Time |
|---|---|---|
| One-line card (next mock, unfinished set, full access) | As an open row, with the arrow moving 3 px | 120 ms |
| Weak section row, hover | Border turns navy at 40%; its name gets an underline | 120 ms |
| Links | Underline 1 to 2 px on hover | 100 ms |
| Notice, close | Fades out, then its space closes, so the cards below slide up instead of jumping | 100 + 180 ms |
| Close button | A round pale-blue fill on hover; white inside the notice | 100 ms |
| "How did it go?" buttons | Hover: pale-blue fill. Press: shrinks to 98% | 120 / 100 ms |
| "How did it go?", close | The card fades to "Your exam date has passed." | 150 ms |
| Time left | Digits swap with no animation and a fixed width | none |
| Mock ends while watching | The words and the button swap with a fade | 150 ms |

**Leaving and coming back**

- A pressed button or row keeps its pressed look until the next page appears, so a slow connection never feels ignored. It resets when the learner comes back with Back.
- After midnight, or when the tab wakes up on a new day, the page refreshes itself quietly. It never does so while a menu is open.
- Scroll position is kept when coming back.

Touch screens get press effects but no hover effects.

`TaskTicks` compares the finished tasks with those seen last in this tab (`rl:home-done`). The first visit in a tab only records them, so old ticks don't play again.

---

## 10. Keyboard and accessibility

- **Headings:** one `h1` (the main heading of the state), then an `h2` for each card. The header line is read first.
- **Today** is a list. Each row reads as one sentence: "Reviews, 6 questions, 9 minutes. Start reviews." A finished one: "Reviews, 6 questions. Done."
- The next task's row is not a link itself. Only its button is, so the same place isn't announced twice.
- **Rules** are a description list: the rule, then its proof, with a hidden "Met" where it is met.
- **Bars** are decoration for screen readers. The row says "Setup, 57%, under 60%, about 3 marks."
- **Time left** is not read out each second. It is announced at 5 minutes, at 1 minute and at the end.
- **Closing a notice** moves focus to the main heading. Closing "How did it go?" moves it to the new heading.
- **Focus ring:** 2 px navy with a 2 px gap, as in the menu.
- **Contrast, checked:** navy on pale blue 11.7 · slate on white 6.9 · slate on pale blue 5.9 · sky on white 5.7 · sky on pale blue 4.9 · navy on mint 9.7.
- "Under 60%" and "Done" are words, never colour alone.
- Every target is at least 44 px. Rows are 72 px or more.

## 11. Sizes and special cases

| Width | Layout |
|---|---|
| Up to 559 px | One column. Mint button full width. Minutes join the detail. Rules and weak rows in two lines |
| 560 to 999 px | One column, 640 px at most. Rows as on desktop |
| 1000 px and up | Two columns |

- **320 px wide and 200% zoom:** nothing is cut and nothing scrolls sideways. "45 minutes today." may wrap.
- **Agentforce:** five sections, longer names such as "Consulting and implementation strategies", ready line 50. Its guide has no written topics, so it has no reading tasks.
- **More than three tasks:** all show. The card grows.
- **Without JavaScript:** everything shows and every link works. The time left shows the minutes at load: "About 48 minutes left."; closing isn't available.
- **Two exams:** the menu's exam name changes the whole page, as it does today.
- **Printing:** the menu hides already. Cards print in one column.

---

## 12. Changes to existing files

| File | Change |
|---|---|
| `src/app/(app)/home/page.tsx` | The real page |
| `src/config/storage.ts`, `src/config/cookies.ts` | The new cookie and tab key |
| `src/mocks/learner.ts` | Reviews due come from `src/mocks/home.ts`, so the menu's count and Today always agree |
| `docs/screens/30-home.md` | The decisions in this brief |
| `docs/screens/SIGNED-IN.md` | Where `ready.ts`, `strength.ts` and `SmallSwitch` are, and that 21, 22, 26 and 29 replace the sample facts |

**Not changed:** the menu, the plan builder, the landing page, the question card, and Haider's and Minahil's folders.

---

## 13. Build order

1. `ready.ts`, `strength.ts` and `logic.ts`, tests first → the mocks table of `SIGNED-IN.md` comes out exactly.
2. `src/mocks/home.ts` and `?state=` → every state has its facts.
3. Cards for a normal day → matches A and B.
4. The other states and loading → matches C and D.
5. The two placeholder pages → every link opens a page.
6. Motion and the small client parts → section 9.
7. Full checks at 375, 768 and 1440 px.

Haider's pull request 4 should be merged first. Without it, "Mock running" has only sample data and "Go back to it" opens a 404.

**For Haider, screen 26:** take the verdict, the four rules and the switch from `src/lib/ready.ts` and `src/components/ready-switch/`. Don't write them again.

## 14. Tests

**Unit**
- Ready rules after mocks 1, 2 and 3; below the pass mark; a mock 14 days old and 15 days old; a repeated question; both exams' ready lines.
- Section strength and order after each mock; a section at exactly 60% is not under it; one mark says "mark".
- The state picker: each of the 11 states, and the order when several fit (a running mock on exam day, ready on a rest day, first visit on a rest day).
- Header line: 10 days, 1 day, today, passed, no date, a new year, and a time zone where it is already tomorrow.
- Total and remaining minutes; a free learner's day never has more than 10 new questions or a mock.
- `?state=` does nothing in production or for another account.
- The new cookie and key are in the storage list.

**Browser**
- Normal day on desktop and phone, against A and B. Exactly one mint button in every state.
- Every state in C and D.
- Every link opens a page, not a 404.
- Finishing a task: the tick plays once, the next task gets the button, and a reload plays nothing.
- Closing a notice, reloading: still closed, with no flash and no jump.
- The countdown runs, and changes at zero.
- A new account: login → set-up → home shows the first visit with its own plan.
- Switching exam changes every card.
- Signed out: login, then back to home.
- Keyboard only, without JavaScript, reduced motion, 200% zoom, 320 px, and an axe scan of every state.

**Existing suites:** all must still pass, above all login and the menu.

## 15. Done when

- [ ] Matches the four images, with the fixes in section 3
- [ ] A new learner knows what to do within five seconds: one mint button, above the fold at 375 × 667 and 1440 × 900
- [ ] Every number comes from the shared functions, and none is typed into a page
- [ ] All 11 states, the notice, the unfinished set and loading exist
- [ ] Every link opens a page
- [ ] Nothing jumps: layout shift under 0.1, also when a notice is closed before a reload
- [ ] No streaks, points, red or sales banner
- [ ] Unit tests, lint, types, build and browser suites pass

---

## 16. When done: Asset Request

**A. Images to generate: none.** The page is text, bars and small line icons.

**Drawn in code:** the small switch (one SVG with two positions), and a right arrow in the site's line style. The book, target, review, clipboard, calendar, clock, tick and close icons exist already.

**B. Optional images: none.** A picture here would push today's work down the page.

**C. Decisions to confirm**

1. **"36 minutes left today."** once something is done, instead of always showing the full 45.
2. **The unfinished set sits right under Today.** The screen file put it last, where phone users would rarely see it.
3. **Setup comes first in "What is still weak"** although it costs fewer marks, because only a section under 60% can block "ready".
4. **After the free check, sections show marks but no percentages.** Two questions per section can't give a fair one.
5. **Free accounts** get 10 practice questions a day, reviews and reading, and no mocks in their plan.
6. **New words:** "36 minutes left today." · "Tomorrow: a rest day." · "Go back to it" · "Mock 2 has ended." · "Go to your result" · "Your exam date has passed." · "Change my exam date" · "Your target date has passed." · "Choose a new date" · "Three short questions make one." · "From your check. An early estimate." · "We moved 3 days of work to the days ahead." · "Your first mock answers this." · "Your first practice set starts this."
