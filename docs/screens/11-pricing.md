# 11. Pricing

**Job:** one offer, said plainly. What is free, what the free account adds, what paying adds, the total, and the refund rule, all on one screen.

**URL:** `/pricing`. Prebuilt.
**Arrives from:** header "Pricing", exam page price block, guide "practise" panel, landing shop.
**Goes to:** cart / checkout (signed-in flow, not a guest screen), exam pages.

Price on the landing page today: **$24 per exam**, one payment, 12 months, no renewal. The spec suggests $19–29; confirm before launch.

## Content, top to bottom

### 1. Top band
- Cloud background with `<Sky tone="…" />`.
- Eyebrow: "PRICING".
- H1: "One payment. Twelve months. No renewal."
- Sub-line: "Start free. Pay only when you want the full mocks and the ready verdict."

### 2. Three columns: Guest · Free account · Full access
Desktop: three cards in a row, "Full access" slightly raised with a navy border. Phones: stacked, Full access first, then a "Compare all" table below.

| | Guest | Free account | Full access, one exam |
|---|---|---|---|
| Price | $0 | $0 | **$24** once |
| Question 1 and the 10-question check | ✓ | ✓ | ✓ |
| Points at risk | ✓ | ✓ | ✓ |
| Study guide | ✓ | ✓ | ✓ |
| Dated study plan | Preview | ✓ | ✓ |
| Practice questions | — | 10 a day, from a smaller set | All (400 original) |
| Missed questions back after 1, 3, 7 days | — | ✓ | ✓ |
| Code reading (B2C) | — | Samples | All |
| Full timed mocks | — | Preview | 3 |
| Ready / not yet verdict | — | Preview | ✓ |
| Button | "Try question 1" | "Create free account" | "Add to cart" |

- Ticks are icons with hidden text ("Included"), dashes read "Not included".
- "Full access" card: exam picker (two radio cards: B2C Commerce Developer / Agentforce Sales Consultant) above the button, so the cart gets the right exam. Uses the existing cart store (`src/components/cart/`).
- Under the price, in mono: "one payment · 12 months access · no renewal · tax shown before you pay".

### 3. Refund, in one box
- Heading: "Refund rule".
- "Full refund within 14 days if you started fewer than two mocks. Ask from your account or email us." Link: "Refund details →" (`/refunds`).

### 4. Paying for someone else
- "Your employer paying? The receipt shows our company details and your exam. Team plans come later." (Team plans are "later" in the spec; no form yet.)

### 5. Questions about price (accordion, FAQPage data)
- "Is there a subscription?" "No. One payment, 12 months, then it simply ends. Nothing renews."
- "Why not lifetime access?" "Exams change. We'd rather promise 12 months of up-to-date questions than lifetime of stale ones."
- "Do you guarantee a pass?" "No. We tell you when you're ready, and give a refund under the rule above."
- "Can I try before paying?" "Yes: question 1, the check, the guide and a free account cost nothing."
- "Why is tax added?" "Some countries charge tax on digital products. You see the total before paying."

### 6. Notice
- "Independent. Not affiliated with Salesforce. Exam fees are paid to Salesforce, not to us."

## States

| State | What changes |
|---|---|
| Already in cart | Button reads "In your cart ✓" and opens the cart drawer |
| Already bought (signed in) | Card shows "You have access until [date]" instead of the button |
| Regional price (later) | Not built. One price everywhere until then |

## Never

- No struck-through "was" price, no "sale ends in", no "most popular" unless it is true.
- No pre-selected add-ons.
- No hidden fees: the total with tax shows before payment.
