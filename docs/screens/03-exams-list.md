# 3. All exams

**Job:** the header's "Exams" link needs somewhere to land. Show the exams we cover, let the visitor pick one, and let them vote for the next.

**URL:** `/exams`. Prebuilt.
**Arrives from:** header "Exams", breadcrumbs on exam pages.
**Goes to:** an exam page (screen 2).

With two exams this page is small on purpose. No search or filters until there are more than a few exams (spec: catalogue search is "later").

## Content, top to bottom

1. **Top band**: cloud background with `<Sky tone="…" />`.
   - Eyebrow (mono): "EXAMS".
   - H1: "Pick your exam."
   - Sub-line: "Start with a free question. No account."
2. **Exam cards**, two side by side on desktop, stacked on phones. Each card is one link to its exam page (the whole card is the tap target, with one visible text link inside for screen readers).
   - Cloud family label (mono, slate): "COMMERCE CLOUD" / "SALES CLOUD".
   - Exam name (Cabinet Grotesk 32 px): "B2C Commerce Developer" / "Agentforce Sales Consultant".
   - Facts line (mono 14 px): "60 q · 105 min · pass 65%" / "60 q · 105 min · pass 73%".
   - Top three sections by weight, as small bars (same style as exam page block 6).
   - "Last checked [date]".
   - Primary button inside the card: "Try question 1 →" (mint).
   - If this device has progress for the exam, a small line: "Your check: 6 of 10" or "Check in progress, question 4".
   - The landing's cover artwork for each exam may be reused at the top of the card (already exists for the shop).
3. **Vote card**: the same "Which exam next?" vote card as the landing shop section (it posts to `/api/vote`). Options are real candidate exams; the percentages are real votes, or hidden until there are enough votes to be meaningful.
4. **Notice**: "Independent. Not affiliated with Salesforce."

## States

- One exam not ready yet: its card shows "Coming soon" instead of the button, and is not a link. No date unless the date is real.
- Vote already sent from this device: the card shows "Thanks, we'll email you when it opens" only if they gave an email; otherwise "Vote counted".

## Search

- Title: "Salesforce exam practice: B2C Commerce Developer and Agentforce Sales Consultant | Readyline" (wording pending the legal check).
- Structured data: ItemList of the exam pages.
