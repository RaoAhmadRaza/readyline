# Build brief: screen 28, Checkout, success and receipt (for a coding agent)

**Source of truth:** `docs/screens/28-checkout.md`. **Visual reference:** `references/screens/28-checkout-desktop.png`, `28-checkout-phone.png`, `28-success.png`, `28-receipt.png`, `28-states.png`. If they disagree: `docs/product-spec.md`, the lead's answers (section 2), the screen's file, this brief, the images.

## 1. Core rules

1. **Never build a card form.** Our pages stop at "Pay"; the payment company's page takes over.
2. The server works out every price, tax and total. The browser only shows them, and sends back the total it showed.
3. Access opens only when the **server** has heard that the payment is confirmed. Opening `/checkout/done` opens nothing.
4. One order at a time for each learner. Pressing Pay twice, or in two tabs, can't make two payments.
5. No countdowns, crossed-out prices, extras ticked in advance, payment logos or security badges.
6. Prices, refund rules and legal wording come from the project's own files. What isn't decided says so on the page.

## 2. The lead's answers

| Subject | Build |
|---|---|
| "Start my access now" not ticked | Block the payment, show "Tick this box to continue." next to the box, and move the page and the focus to it |
| Total | $25.20 on checkout, receipt and Account |
| Waiting | After 30 seconds also show a "Go to home" button |
| Shared code | Not needed for this screen |

## 3. Routes and files

| Address | What |
|---|---|
| `/checkout?exam=<slug>` | Checkout for one exam. Repeat `exam` for more. Without it, the exams in the cart. Guests can open it. Slim `AppTopBar`, no menu |
| `/checkout/done?order=<id>` | Waiting, failed or "You're in." |
| `/account/receipts/[id]` | Receipt, login needed. Minahil's Account page links here |
| `/checkout/sample-payment/[order]` | Stand-in for the payment company's page. Development only, clearly labelled, no card fields |

| File | Holds |
|---|---|
| `src/mocks/checkout/tax.ts` | Sample countries and taxes |
| `src/mocks/checkout/orders.ts` | Quotes, orders, access and receipts. Server only |
| `src/app/api/checkout/…` | `quote` (GET), start an order (POST), an order's status (GET), the sample payment's answer (POST) |
| `src/components/checkout/` | Pure `logic.ts` and `types.ts`, the pages, `checkout.css` |
| `src/mocks/mock-exam/list.ts` | `accessOf` also counts paid orders, so a buyer can start mock 1 |

Reuse: `products.ts` (price), `PRICING`, `REFUNDS`, `QUESTION_BANK`, `PROCESSORS` (the payment company's name), `LEGAL` (seller), `EmailLinkForm` and `useEmailLink` (login), `connection.ts` (offline), `useCart`.

## 4. Checkout

**1024 px and wider:** two columns inside 1120 px, 595 and 500 px, 24 px apart. **Below:** one column, at most 640 px. **Below 768 px:** total and Pay sit in a white bar fixed to the bottom. It is the same button, not a second one.

Left: "What you get" (exam, then five rows with a mint tick), "Not for you if…". Right, "Your order":

1. Each exam, "Full access, 12 months", price
2. Country. Without a known country: "Choose your country", total "–", button "Pay"
3. The tax by name, or the notice "We couldn't work out the tax. Try again", or "Connect to pay."
4. "Total today", the biggest number on the page (52 px, 44 px on phones)
5. "Buying for a company?": company name, address, tax number. A filled address or tax number needs the company name
6. "Start my access now", not ticked, with the chip "Legal wording to confirm"
7. "Pay $25.20", mint, 56 px. Grey when it can't work
8. The payment company line, then the refund rule with "Refund details →"

Last line of the page: "Independent. Not affiliated with Salesforce. Exam fees are paid to Salesforce, not to us."

**Not logged in:** the email form stands first in the order card. Items 5 and 6 wait until after login; Pay is grey, and pressing it moves the focus to the email. The link returns to the same exams and country.

**Pressing Pay** checks, in this order: login, connection, country, total, company name, the box. The first problem gets the focus.

## 5. States

| State | Build |
|---|---|
| Waiting | "Payment received. Opening your access…" The page asks the server every 3 seconds and changes by itself |
| Waiting, 30 seconds | "This is taking longer than usual." "We'll email you. You won't be charged twice." and "Go to home". It keeps asking. A refresh doesn't start the 30 seconds again |
| Failed | "The payment didn't go through." "Nothing was charged." "Try again" |
| Came back without paying | The same country, company details and tick, from the open order. No message |
| Already owned | "You already have this until 4 January 2028." "Go to home". No Pay |
| One of two owned | It leaves the order, with a line that says so. *New wording* |
| Empty cart | "Your cart is empty." "Pick an exam guide", as in the cart |
| Pay page doesn't open | "We couldn't open the payment page. Nothing was charged. Try again." *New wording* |
| Total changed meanwhile | "The total changed. Check it, then press Pay again." *New wording* |
| Offline | "Connect to pay." The button is grey and nothing is sent later |

## 6. Success and receipt

Success: mint tick, "You're in.", "Full access to … until …", one mint button, "Receipt sent to a***@gmail.com" with "View receipt". The button is "Start mock 1" when mock 1 is planned for today, "See my updated plan" when there is a plan, else "Go to home". The bought exams leave the cart.

Receipt: number, date, seller ("To be added" from `LEGAL` until real), buyer, items, tax, total, how it was paid. One page on A4, black on white, without the top bar and the button.

## 7. Look and accessibility

App tokens of `docs/design-handover.md`; classes start with `checkout-`, in `@layer components`. CSS motion of 160 ms or less, none with reduced motion. One mint button in each view. Text at least 13 px, targets at least 44 px. Errors have an icon and words, `aria-invalid` and `aria-describedby`. Waiting and results are announced. Each page has one `h1`.

## 8. Development samples

`/checkout?exam=b2c-commerce-developer&sample=` `new` (the sample learner on 4 January 2027, before paying; the whole path works), `tax`, `guest`. `/checkout/done?sample=` `paid`, `waiting`, `slow`, `failed`. None exists in a production build.

## 9. Tests

Unit: money and dates, quote, tax, one order only, access only after confirmation, nobody else's order or receipt, tampered totals and exams, production refuses to take a payment, no card field anywhere. Browser: the whole path, guest login and back, every state, keyboard only, focus on the box, double click, offline, 320 to 1440 px, 200% zoom, print, reduced motion, axe.
