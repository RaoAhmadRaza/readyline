# Feature picks: Muhammad Haider

These nine features come from comparing the 116 features in `docs/product-spec.md` with our 25-portal evaluation and `salesforce-portal-features.csv` (91 portals). None of them is already decided or rejected.

**Evidence:** *tested* means we tried it ourselves on 23 December 2026, *used* means the earlier research reviewer tried it, *seen* means it was visible on the site, and *claimed* means the site says so but nobody tested it.

| # | Feature | Spec status | Where it lives |
|---|---|---|---|
| 1 | Business Manager Click-Path | New | Hands-on tab |
| 2 | B2C code drills | Next | Hands-on tab |
| 3 | Weak-first practice | Next | Practice page |
| 4 | Real-screen explanations | Next | Under the answer |
| 5 | Time per question | Next | Mock results |
| 6 | Printable gap report | New | Check and mock results |
| 7 | Smart reminders | Next | Account settings |
| 8 | Retake plan | Next | Exam page |
| 9 | Personal notes | Next | Question card |

## 1. Business Manager Click-Path

- **What it does:** The learner gets a task, such as "Open the cartridge path for RefArch", and clicks through a practice menu to the right page. The system checks the path and explains the first wrong step.
- **Who has it:** We found none in the 91 portals. Certifyforce comes closest, with numbered Setup screenshots.
- **Why learners need it:** Data management in Business Manager is 14 of the 60 B2C questions, and Setup tasks such as the cartridge path add to that. Salesforce offers no free B2C sandbox to practise in.
- **How ours is better:** Learners find the setting themselves. It needs no sandbox, Salesforce login or AI.

## 2. B2C code drills

- **What it does:** The learner writes a short piece of code. Requirements tick off as they are met, with hints and a model answer.
- **Who has it:** ApexSensei checks Apex code in a browser editor (used). ForceDigest has exercises for a free Developer Edition org (seen). We found no B2C Commerce version.
- **Why learners need it:** Application development is 32 of the 60 B2C questions.
- **How ours is better:** It covers controllers, ISML and OCAPI settings, and runs in our own practice environment, so no sandbox is needed.

## 3. Weak-first practice

- **What it does:** One button builds a set of 10, 20 or 30 questions: weak sections first, then unseen questions, then older misses.
- **Who has it:** CramForce has a "Drill weak sections" button on its results page (tested). ForceDigest and Praxis Academy describe similar practice (claimed).
- **Why learners need it:** They have limited evenings and should not have to choose what to practise.
- **How ours is better:** It ranks sections by exam points lost, so a weak section worth 15% of the exam comes before one worth 8%.

## 4. Real-screen explanations

- **What it does:** The explanation shows the screen where a setting lives, with numbered points the learner can tap.
- **Who has it:** Certifyforce shows a real Flow Builder screen with three numbered points; tapping one dims the rest (tested). It covers Admin topics. K2U and Get Force Certified say they include screenshots (claimed).
- **Why learners need it:** Many cannot open Business Manager themselves, so text alone is hard to picture.
- **How ours is better:** It covers B2C Commerce, and every screen shows its source and check date.

## 5. Time per question

- **What it does:** After a mock, it shows the slowest questions and the average time per section.
- **Who has it:** BlueForce shows average time for the mock and for each section (tested). Its average also counts unanswered questions and time away from the page.
- **Why learners need it:** The mock allows 105 minutes for 60 questions, which is 1 minute 45 seconds each.
- **How ours is better:** We count only answered questions, list the slowest ones, and separate "slow but right" from "slow and wrong".

## 6. Printable gap report

- **What it does:** One page after the check or a mock: weak sections, points at risk and the next step for each. The learner can print it.
- **Who has it:** The Art of Service shows a score by section, names the section to revise first, and offers to email the results (tested). We did not find a printable page.
- **Why learners need it:** They can keep it beside them while they study, or show it to a mentor.
- **How ours is better:** It is ranked by exam points lost, not only by percentage. It holds results only, never questions.

## 7. Smart reminders

- **What it does:** It tells the learner when reviews are due or the exam is close.
- **Who has it:** CertSafari emails weak spots 2 days before the exam (seen). Cert Espresso shows reminders only inside the browser (seen).
- **Why learners need it:** Reviews after 1, 3 and 7 days work only if learners come back.
- **How ours is better:** It sends only useful messages, and each one switches off with one click.

## 8. Retake plan

- **What it does:** It turns the official section results into a new dated study plan.
- **Who has it:** Certifyforce turns section feedback into a study order (seen).
- **Why learners need it:** After a failed exam, they need to know what to fix before paying for a retake.
- **How ours is better:** It ranks by exam points lost and starts a dated plan at once.

## 9. Personal notes

- **What it does:** The learner adds a short note to a question.
- **Who has it:** GetCertiy has "Add my own memory trick" (tested). CertBolt opens a note box on the question (used). CertSafari groups notes by domain (seen).
- **Why learners need it:** Their own words help them remember.
- **How ours is better:** The note returns with the question in reviews.

## How the work is split

Minahil Jamshaid covers Fix the Store tickets, Trap tags with memory tip, Exam Change Radar, Confidence rating, Flashcards with glossary, and Daily challenge.

After the split, I added Smart reminders, Retake plan and Personal notes.

## How we avoid crowding

Click-Path and code drills share one new tab, Hands-on. The others sit inside pages that are already planned or built.

## Limits

Paid and logged-in areas of competitors were mostly not opened. "We found none" means we did not see it, not that it cannot exist.
