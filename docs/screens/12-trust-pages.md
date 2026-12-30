# 12. Trust pages: Method, Corrections, Updates, Refunds

**Job:** prove every claim the rest of the site makes. Plain text, dated, nothing decorative. If a page says it, it must be true today.

**URLs:** `/method`, `/corrections`, `/updates`, `/refunds`. All prebuilt. All linked from the footer.

## Shared layout (one template for all four)

- Cloud background, no clouds after a short top band.
- **Top**: eyebrow (mono), H1, one-sentence summary, "Last updated [date]" (mono, slate).
- **Body**: one reading column, max 68 characters, General Sans 18 px / 1.65. On desktop, a sticky "On this page" contents list on the left (same as the guide).
- **H2s** with anchor links, so other pages can link to `/method#ready`.
- Tables in white cards with mono headers.
- **Bottom**: "Something wrong on this page? Email [support address]." and the not-affiliated notice.
- No images. Optional simple diagrams built in code (never generated images), each with a text version.

---

## `/method`: How we make questions and decide "ready"

H1: "How we make questions, and how we decide you're ready."

| Anchor | Section | Content |
|---|---|---|
| `#who` | Who writes and checks | Names, credentials and what each person checks. **Blocked until decided** (spec §12). Never invent names or credentials |
| `#steps` | Every question's path | Draft → checked by an expert → checked by a second person → published → due for recheck → retired. "Nothing is published with one pair of eyes." Shown as a horizontal step list (the landing trust section style) with text underneath |
| `#checks` | Automatic checks | Every option has a reason; a source is present; right answers spread evenly across positions ("always picking B must fail"); the right answer is not usually the longest; no near-copies |
| `#original` | Original means original | "Nobody may submit questions remembered from a real exam. Authors confirm this in writing. If one gets in, it is removed." Plus a short warning about dump sites |
| `#points-at-risk` | Points at risk | The formula, the worked B2C example (32 × 30 % ≈ 10 vs 7 × 60 % ≈ 4), and why it beats ranking by percentage |
| `#reviews` | Missed questions | 1, 3, 7 days; wrong goes back to 1 day; missing a day only moves dates |
| `#plan` | How the plan is built | The six plan rules from screen 8, including that the time estimate is a proposal |
| `#ready` | When we say ready | The four rules with each exam's numbers (B2C 45 of 60, Sales 50 of 60; 60 % per section across two mocks; mocks unseen; latest under 14 days). "We never say 'you will pass'." "These numbers change only when real results justify it, with a note in Updates" |
| `#pools` | Why mocks stay unseen | Mock questions are kept apart from practice; 180 mock + 20 check + 200 practice = 400 per exam |
| `#results` | Does it work? | What we measure (spec §11). "We'll publish how many 'ready' learners passed once enough people have told us, with the number of answers beside it." Until then: "Not enough answers yet." |

---

## `/corrections`: Every fixed question

H1: "Corrections." Summary: "Every question we fixed, what was wrong and when."

- **Filter row**: exam (All / B2C / Sales) as pills; a search box for a reference code ("#B2C-0142").
- **List**, newest first, one row each:

```
9 Dec 2026   #B2C-0142   Application development
What was wrong: option C's reason said dw.json sets the cartridge path.
What changed:   reason corrected; source link updated.
Rescored:       no (the right answer did not change)   Reported by a learner
```

- Fields: date fixed, reference code, section, what was wrong, what changed, rescored yes/no (and "learners who answered it were rescored on [date]" when yes), who found it (learner report / our recheck / release watch).
- Each row has an anchor (`/corrections#B2C-0142`) so explanations can link here.
- **Empty state before launch**: "No corrections yet. When we fix a question, it appears here with what was wrong." The landing page's sample rows are illustrations and must not appear here.
- Pagination: 50 per page, "Load more".

---

## `/updates`: What changed after each Salesforce release

H1: "Updates." Summary: "What we changed after each Salesforce release and exam update."

- **Release watch strip** at the top: the last and next releases as pills, e.g. "Summer '26 ✓", "Winter '27 ✓", "Spring '27 · in review" (tangerine dot). Dates are real release dates from Salesforce's public calendar.
- **Entries**, newest first:
  - Title: "Winter '27: B2C Commerce Developer rechecked".
  - Date, exam, and counts that come from the question bank: "[n] questions rechecked · [n] updated · [n] retired · [n] added".
  - What changed in plain words, and links to the affected guide topics and corrections.
  - Changes to our own rules (ready line, plan) are also logged here, with why.
- RSS feed link (`/updates.xml`) for people who follow releases.

---

## `/refunds`: Refunds

H1: "Refunds." Summary: "Full refund within 14 days if you started fewer than two mocks."

Sections:
1. **The rule**, in one sentence, then what counts: "Started a mock" means you pressed "Start the clock" on it.
2. **How to ask**: "From your account: Account → Receipts → Request refund. Or email [support address] with your receipt number." No reason required.
3. **How long**: "We reply within one working day. The money goes back to the card you paid with; your bank decides how long that takes."
4. **What happens to access**: ends when the refund is issued.
5. **Outside the rule**: "Write to us anyway. We look at every case."

Wording to be checked against the payment provider's terms and local consumer law before launch.

## Never

- No claims we cannot show (learner counts, pass rates, "trusted by").
- No undated statements: every page and entry has a date.
