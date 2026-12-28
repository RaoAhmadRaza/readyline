# Feature picks: Minahil Jamshaid

Design proposal, 24 December 2026. Six features, each with a flow file in this folder. No website code was changed.

**Evidence.** The competitor facts come from my benchmark of portals #31–#60, updated 20 December 2026. It was a homepage-level check, so "not seen" does not mean "does not exist". Paid and logged-in areas were not opened.

**Not mine.** Business Manager Click-Path, SFRA Code Drills and time per question belong to my teammate, Muhammad Haider. None of my features includes them.

| # | Feature | Spec status | Closest decided feature | Flow |
|---|---|---|---|---|
| 1 | Fix the Store tickets | New | Code-reading questions (Launch) | `01-fix-the-store.html` |
| 2 | Trap tags with memory tip | Trap tag and phrase: new. Memory tip: Next | "Easy to mix up" note and a reason for every option (both Launch, built) | `02-trap-tags.html` |
| 3 | Exam Change Radar | New for learners | The Updates page and its release watch (built) | `03-exam-change-radar.html` |
| 4 | Confidence rating | Base idea is Next | Confidence rating per answer (Next) | `04-confidence-check.html` |
| 5 | Glossary drawer + flashcards | Base idea is Next | Glossary and Flashcards (both Next) | `05-glossary-flashcards.html` |
| 6 | Daily challenge | Base idea is Next | Question of the day (Next) | `06-daily-challenge.html` |

None of the six is rejected in `docs/product-spec.md`.

## 1. Fix the Store tickets

- **What it does:** A merchant or shopper reports a problem with a B2C Commerce store. The learner reads short clues, chooses the root cause, then sees the fix and why every other cause is ruled out.
- **Spec status:** New. The closest decided features are code-reading questions (Launch: "what it does, what is wrong or which line to change") and case studies (Later). A ticket starts from what someone sees in the store, not from code. It is one diagnosis in several steps, not several separate questions.
- **Who has it:** ExamIT Lab (#38) has a "Fix It Challenge" with 9 troubleshooting tickets, not listed as Salesforce-specific.
- **How ours differs:** Every ticket is about a B2C Commerce store problem. Learners never click through Business Manager (Click-Path) or write code (Code Drills).
- **Why our learners need it:** The B2C exam asks about real store situations. Data management is about 14 of the 60 questions, and Setup and Application development problems often show up first as something wrong in the store.
- **Why I chose it:** It trains the step that a list of facts does not: going from a symptom to its cause.

## 2. Trap tags with memory tip

- **What it does:** After answering, the learner sees three things: which option was the trap, the phrase in the question that decides the answer, and a one-line memory tip.
- **The memory tip:** One line that helps the learner remember this answer, such as "Append adds to the base route. Replace throws it away." Our authors write it and an expert checks it, like the rest of the question. It is never written by AI.
- **Spec status:** The trap tag and the deciding phrase are new. The memory tip is already listed as Next in the spec (§8, "Ideas worth taking from single sites", Questions). A reason for every option is already decided and built, so it is not part of what is new here. The closest decided feature is the "Easy to mix up" note (Launch, built), which compares two ideas in general. A trap tag points to one option, the deciding phrase is highlighted inside the question, and the tip is one line about this answer.
- **Who has it:** BeReady Education (#36) labels some options as "traps". Acedify (#48) explains answers against the line that decides them. CertPath (#46) gives a memory tip with its explanations.
- **How ours differs:** It shows all three together, after every answer, and every tip is written and checked by people.
- **Why our learners need it:** Many misses come from reading past the words that decide the question. Seeing those words teaches the learner how to read the next question, and the tip gives them one line to keep.
- **Why I chose it:** It is cheap to build on the existing explanation panel. The real work is three more fields per question for authors and checkers.

## 3. Exam Change Radar

- **What it does:** When the official exam guide changes, every affected question is marked "Needs review". Learners can see what changed, and when the question was rechecked.
- **Spec status:** New for learners. Related decided parts: the Updates page and its release watch (§5, built at `/updates`), the "due for recheck" question status (§5), and "Exam change calendar" and "Fresh mock when questions change" (§8, Next).
- **The Updates page today** (checked in `src/components/trustpages/UpdatesPage.tsx`, `content/updates/` and `src/config/releases.ts`):
  - It is its own page, with an RSS feed at `/updates.xml`.
  - Its release watch shows each Salesforce release as rechecked, in review or upcoming.
  - It lists dated entries by month, for one exam or for all. An entry starts from a Salesforce release or a change to our own rules, such as the ready line.
  - A release entry counts the questions rechecked, updated, retired and added, and links to the guide topic and the matching correction.
  - Both entries in the repo are drafts today, and the counts stay empty until the question bank is in a database.
- **What the Radar adds:**
  - A "Needs review" mark on each affected question, where the learner practises.
  - Exam guide changes as a trigger, not only Salesforce releases. The change joins the release watch, marked in review.
  - Which questions are affected, and the objective before and after, one tap from the question.
  - "Rechecked · [date]" on the question when the recheck is done, with the change written into the Updates page.
  - Proposed, still to confirm: marked questions stay out of new mocks.
- **Who has it:** CertSafari (#50) shows a "last checked for updates" stamp for each vendor. CertArea (#49) shows a "last checked" date, the retirement date and the replacement exam.
- **How ours differs:** It marks the individual questions. No portal was seen doing this. It does not replace our Updates page: it feeds it.
- **Why our learners need it:** The ready verdict is only honest if the questions match the current exam guide.
- **Why I chose it:** It makes an existing promise visible on the question itself: we say what changed, and when.

## 4. Confidence rating

- **What it does:** Learners rate each answer Sure or Not sure. Results sort answers into four groups: known, lucky guess, confident mistake and known gap. There is no time per question or pacing, because my teammate owns that.
- **Spec status: the base idea is already Next.** The spec lists "Confidence rating per answer: Sure / Not sure. Finds lucky guesses" as Next, with the rule that a right answer marked Not sure comes back once.
- **What my version adds:** The four groups on the results screen, with one next step for each. Confident mistakes are shown first. Rating is always optional: a learner can skip it and still check the answer. In a mock the groups appear only after submitting. Unrated and "I don't know" answers are counted on their own, not in the four groups.
- **Who has it:** Acedify (#48) classes items as fluent, fragile, guessed or real gap.
- **Why our learners need it:** A lucky guess looks like knowledge in a score, and a confident mistake is the hardest kind to fix.
- **Why I chose it:** It makes "am I ready?" more honest without adding questions.

## 5. Glossary drawer + flashcards

- **What it does:** Learners open a term's meaning without leaving the question, save it, and revise saved terms as flashcards.
- **Spec status: the base idea is already Next.** The spec lists Glossary ("short definitions, linked from questions") and Flashcards ("terms and easy-to-mix-up pairs") as Next.
- **What my version adds:** The meaning opens in a drawer inside the question. Saving a term adds it to the learner's own cards. B2C Commerce terms only. The drawer is unavailable during a timed mock, and the term a question is testing is never linked. Proposed: "Not yet" cards return after 1, 3 and 7 days.
- **Who has it:** Salesforce Dictionary (#40) has 1,300+ terms, compare-terms pages and spaced-repetition flashcards.
- **How ours differs:** It opens inside the question, and it covers B2C Commerce terms only.
- **Why our learners need it:** B2C Commerce has many close terms, such as master and storefront catalog. Leaving the question to look one up breaks focus.
- **Why I chose it:** The learner's own cards come from what they actually needed to look up.

## 6. Daily challenge

- **What it does:** One short B2C Commerce scenario every day, done in a few minutes, the same one for everyone.
- **Spec status: the base idea is already Next.** The spec lists "Question of the day: page and optional email" as Next.
- **What my version adds:** One B2C Commerce scenario a day. It is kept apart from Fix the Store tickets (several steps, chosen by the learner, any time) and from today's plan on the dashboard (personal, built from the learner's plan). It keeps no streak, which fits the spec's "never guilt", and never uses mock questions.
- **No email:** I left out the optional email because it overlaps with my teammate's Smart reminders.
- **Who has it:** Salesforce Dictionary (#40) has "Daily 5", five questions a day. ExamIT Lab (#38) has a Daily Challenge.
- **How ours differs:** One B2C Commerce scenario a day, not a set of questions.
- **Why our learners need it:** Working people with limited evenings can keep in touch with the exam on days they cannot study.
- **Why I chose it:** It gives a reason to come back the next day, one of the spec's success measures (§11), without guilt or streaks.

## Rules all six follow

- Original content only, checked by two experts, like every question.
- Tickets, daily challenges and glossary terms never use mock questions, so every mock stays unseen.
- Answers, traps, deciding phrases and memory tips reach the browser only after the learner answers.
- Right and wrong always use an icon and a word, not colour alone.

## Still open

1. Free or paid, for each feature.
2. Where the ticket list lives in the app.
3. Whether questions marked "Needs review" stay out of new mocks, and whether they still count in points at risk.
4. Whether existing questions get trap tags before launch, or only new ones.
5. Whether the 10-question check offers the confidence rating.
6. Whether guests can open the daily challenge, and when its day starts.
