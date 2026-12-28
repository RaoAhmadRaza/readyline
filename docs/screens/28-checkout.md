# 28. Checkout, success and receipt

**Job:** a clear price, one payment and access straight away. No surprises.

**Who:** Haider
**URLs:** `/checkout`, `/checkout/done`, `/account/receipts/[id]`
**Arrives from:** the cart, pricing (11), the mock list for a free account (24).
**Goes to:** the payment company's page, then success, then home or the first mock.

The payment company isn't chosen. Build our pages only, with a sample "payment" step between them. **Never build a card form.**

## A. Checkout

Two columns on desktop, one on phones with the total near the button.

**Left, "What you get":** the exam's name, then "All practice questions · 3 full mocks · Ready or not yet after each mock · 12 months · Ends by itself, never renews". Read the numbers from config.

**Left, "Not for you if…":** "your exam is this week, or you want a promise that you will pass. We don't give one."

**Right, the order card:**
1. Exam and price: $24.00
2. Country (decides the tax)
3. Tax, by name: "VAT 5%: $1.20" (an example, clearly sample data)
4. **Total today: $25.20**, the biggest number on the page
5. "Buying for a company?" opens company name, address and tax number
6. A tick box, not ticked: "Start my access now" with the legal wording from the terms page. **Wording to confirm**
7. Mint button: "Pay $25.20"
8. "You pay on [payment company]'s secure page. We never see your card."
9. The refund rule in one line, linking to refunds

A learner who isn't logged in gives an email first, as in login (17), without leaving the page.

## B. Success (`/checkout/done`)

- "You're in." · "Full access to B2C Commerce Developer until 4 January 2028."
- Mint button, one next step: "See my updated plan" (or "Start mock 1" if it is planned for today).
- "Receipt sent to a***@gmail.com" with "View receipt".

Access opens only after **the server** hears from the payment company, not because this page was opened.

## C. Receipt

Seller details, receipt number, date, buyer, item, price, tax, total, how it was paid. Prints on one page. Seller details come from the legal config and show "To be added" until they are real.

## States

| State | What shows |
|---|---|
| Waiting for confirmation | "Payment received. Opening your access…" After 30 seconds: "This is taking longer than usual. We'll email you. You won't be charged twice." |
| Payment failed | "The payment didn't go through. Nothing was charged." with "Try again". Only say this when the payment company confirms it |
| Learner came back without paying | The checkout as they left it. No message about "forgetting something" |
| Already owns this exam | "You already have this until 4 January 2028." with "Go to home". No pay button |
| Total can't be worked out | "We couldn't work out the tax. Try again." The pay button stays off |
| Pay pressed twice | One payment only |
| Offline | "Connect to pay." |

## Sample data

Today Mon 4 January 2027. The price comes from the cart's product data and is not final.

## Images to make

Checkout on desktop; checkout on phone; success; the receipt; a states sheet (waiting, failed, already owned, company details open).

## Never

Countdowns, crossed-out prices, extras ticked in advance, "Only today", made-up payment logos or security badges.
