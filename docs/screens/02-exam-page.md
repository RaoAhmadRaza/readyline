# 2. Exam page with question 1

**Job:** let a visitor from Google or the home page answer a real question within seconds, then lead them into the 10-question check. It is also the page Google ranks for the exam, so it carries every fact a searcher wants.

**URL:** `/exams/b2c-commerce-developer` and `/exams/agentforce-sales-consultant`. One layout, data per exam.
**Arrives from:** home ("Try question 1", exam cards, shop), `/exams`, search, old exam names (redirected here).
**Goes to:** the check (screen 4), the guide (9), pricing (11), method (12).
**Prebuilt** (static). No 3D, no GSAP. Personal parts (continue banner) are added after load from this device's storage, without moving the layout.

## Order of the page

| # | Block | Anchor |
|---|---|---|
| 1 | Top band: title and key facts | `#top` |
| 2 | Continue banner (only if there is saved progress) | — |
| 3 | Question 1 | `#question-1` |
| 4 | What the check gives you | `#check` |
| 5 | Exam facts | `#facts` |
| 6 | Section weights | `#sections` |
| 7 | How "ready" is decided | `#ready` |
| 8 | Study guide teaser | `#guide` |
| 9 | How we make questions | `#method` |
| 10 | Price | `#price` |
| 11 | Common questions | `#faq` |
| 12 | Not-affiliated notice and old names | `#about` |

## 1. Top band

- Sky blue band with `<Sky tone="…" />`, white text. Height: content only (no full-screen hero), so question 1 shows above the fold at 1440 × 900 and its first option is visible at 375 × 740.
- **Breadcrumb** (mono 13 px, white 80 %): "Exams / B2C Commerce Developer". Marked up as BreadcrumbList.
- **Eyebrow** (mono 13 px, cyan): "COMMERCE CLOUD · COMM-DEV-101".
- **H1** (Cabinet Grotesk, 56 px desktop / 36 px phone, white): "B2C Commerce Developer practice exam". The full official name appears in the facts block. Wording waits for the legal check on exam names.
- **Sub-line** (General Sans 19 px, white 90 %): "Answer a real question now. No account. Every option explained, with the official source."
- **Fact chips** (row of three pills, white 12 % fill, white text, mono 14 px): "60 questions · 105 min · pass 65%". For Sales: "60 questions · 105 min · pass 73%".
- **Last checked** (mono 13 px, white 70 %): "Exam facts checked against the official guide on [date]". Links to `#facts`.
- **Desktop only**, right side: nothing decorative. The question card starts right below; the band is short on purpose.

## 2. Continue banner

Shown only when this device has a started or finished check for this exam. Full spec in screen 5. Sits between the band and question 1, so a returning guest sees it first.

## 3. Question 1

- Label above the card: "QUESTION 1 · FREE" in mono, navy, and a small white sticker "no sign-up" (same hand-made sticker style as the landing).
- The question card (screen 1), on the cloud background, max width 760 px, centred; on desktop it overlaps the band's bottom edge by 48 px so the eye goes straight to it.
- Question 1 is the same for everyone and is never part of the check or a mock pool. It is chosen to be clear, mid-difficulty and from the largest section (Application development for B2C, Consulting and implementation strategies for Sales).
- **After checking**, the card's next button reads **"Take the 10-question check →"** (mint), with a sub-line "10 questions · every section · no timer · no account". Clicking goes to screen 4.
- If the guest has already finished a check, the next button reads "See my result" instead and the banner in block 2 is shown.

## 4. What the check gives you (`#check`)

Three steps in a row (stacked on phones), each a white card with a number in DSEG7:

1. **"10 questions"**: "One or more from every exam section, weighted like the real exam."
2. **"Points at risk"**: "Your sections ranked by how many exam marks each is costing you."
3. **"A dated plan"**: "Tell us your exam date and free evenings. Get a day-by-day plan."

Then the mint button "Start the 10-question check" and a slate line: "Takes most people a few minutes. You can stop and come back on this device." (Do not state a number of minutes until we have measured it.)

## 5. Exam facts (`#facts`)

A two-column table (label / value), white card, mono labels, body values. Every value comes from the official exam guide and is rechecked on a schedule.

| Label | B2C value | Sales value |
|---|---|---|
| Official name | [from official guide] | [from official guide] |
| Scored questions | 60 | 60 |
| Unscored questions | 5 | up to 5 |
| Time | 105 minutes | 105 minutes |
| Pass mark | 65 % (39 of 60) | 73 % (44 of 60) |
| Exam fee | [from official guide] | [from official guide] |
| Retake fee | [from official guide] | [from official guide] |
| Where | [onsite / online proctored, from guide] | [same] |
| Prerequisite | [from guide, or "None"] | [same] |
| Keeping it current | [maintenance rule, from guide] | [same] |

Below the table: "Source: official exam guide ↗ · checked [date]". If a fact cannot be confirmed, the row is left out rather than guessed.

## 6. Section weights (`#sections`)

- Heading: "What the exam covers".
- A horizontal bar per section, sorted largest first. Each row: section name, bar (sky fill on pale blue track, length = weight), weight in %, and "≈ 32 of 60 questions" in slate mono.
- B2C: Application development 53 % (≈ 32), Data management using Business Manager 24 % (≈ 14), Work with a B2C site 12 % (≈ 7), Setup 11 % (≈ 7).
- Sales: Consulting and implementation strategies 25 % (≈ 15), Practical application 24 % (≈ 14), Sales lifecycle 20 % (≈ 12), Data management 18 % (≈ 11), Predictive and generative AI 13 % (≈ 8).
- Each name links to its guide section (screen 10).
- B2C only, under the bars: "More than half the exam is Application development, much of it reading code. Our guide and practice include code reading."
- Bars are a real table underneath (screen readers read rows, not a picture).

## 7. How "ready" is decided (`#ready`)

- Heading: "When we say ready".
- The four rules as a numbered list, with the exam's numbers filled in: "1. Two mocks in a row at 45 of 60 or more" (B2C; 50 of 60 for Sales). "2. Both made of questions you have never seen." "3. No section under 60 % across both." "4. The latest mock less than 14 days old."
- One line: "We never say 'you will pass'. We say ready, or not yet and why." Link: "How we decide →" to `/method#ready`.

## 8. Study guide teaser (`#guide`)

- Heading: "Free study guide". One sentence: "One page per exam section, written from the official documentation. Every practice miss links to the right topic."
- The section names as chips linking to each guide section. Button (navy outline): "Open the study guide".

## 9. How we make questions (`#method`)

- Three short rows with a ✓: "Written by [who, once decided]", "Checked by a second expert", "Linked to official documentation". One row with ✗: "Never questions remembered from a real exam".
- Link: "Read the method →" and "See corrections →".

## 10. Price (`#price`)

- A compact white panel: "Full access for this exam", price "$24" (to confirm), "one payment · 12 months · no renewal". What paid adds: "400 original questions, 3 full mocks, code reading, the ready verdict".
- What stays free: "Question 1, the 10-question check, points at risk and the study guide".
- Buttons: "Add to cart" (uses the existing cart from the shop section) and a text link "Compare free and paid →" to `/pricing`.
- Line under it: "14-day refund if you started fewer than two mocks."

## 11. Common questions (`#faq`)

Base UI Accordion, first item open. Each answer is 1–3 sentences, true and dated where needed. Marked up as FAQPage structured data, using the same text that is on screen.

Suggested questions: "Is this official?", "Are these real exam questions?", "How many questions does the exam have?", "What is the pass mark?", "Which section matters most?", "Do I need an account?", "How do you decide I'm ready?", "What if I fail after you said ready?", "How often are questions updated?", "What is the refund rule?"

## 12. Notice and old names (`#about`)

- "Independent. Not affiliated with Salesforce." in a plain line, slate.
- "Formerly known as: [old credential names, from official sources]" so old searches land here. Each old URL redirects (301) to this page.

## Phone layout (375 px)

- Band: breadcrumb, eyebrow, H1 on two lines, chips wrap onto two rows, sub-line under H1.
- Question card full width with 16 px side margins; the action row sticks to the bottom while the card is in view.
- After question 1 has scrolled out of view, a slim bottom bar appears: "Take the 10-question check →" (mint). It hides again near the footer and while the keyboard is open.
- All other blocks stack in one column. Weights bars use the full width, with the "≈ questions" moving under the name.

## States

| State | What changes |
|---|---|
| First visit | As above |
| Question 1 answered earlier (this device) | Card opens already checked, showing their answer and the explanation, with "Answer again" as a text link |
| Check in progress | Continue banner; question 1's button reads "Continue the check" |
| Check finished | Continue banner shows the score; question 1's button reads "See my result" |
| JavaScript off or failed | Question and options still render; "Check answer" is a form post to the server that returns the same page with the explanation |
| Exam retired or renamed | Banner at the top: "This exam was replaced by [new]" with a link, and facts marked "historic" |

## Search

- Title: "B2C Commerce Developer practice exam: free question, every option explained | Readyline" (≤ 60 characters version to be cut).
- Description: "Answer a free question now, then a 10-question check that ranks the sections costing you marks. Original questions, official sources, no account."
- Structured data: BreadcrumbList, FAQPage. No fake ratings.
- One H1. Headings in order. Canonical URL without parameters.

## Never

- No email gate, no pop-up, no cookie wall before question 1.
- No countdown, no "X people are studying now", no invented pass rates.
- No Salesforce logo, mascot or badge artwork.
