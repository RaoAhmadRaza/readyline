# 14. Privacy and Terms

**Job:** the two pages any site that takes payment and emails needs. Plain language first, legal detail second.

**URLs:** `/privacy`, `/terms`. Prebuilt. Same template as the trust pages (screen 12).

Not in the product spec; added because sign-in, payment and the contact form collect personal data. **A lawyer must review both before launch** (spec §12 already asks for a lawyer on naming and the not-affiliated notice). The outlines below are what the pages must cover, not final wording.

## `/privacy`

H1: "Privacy." Summary box at the top, in plain words:
- "We collect only what the product needs."
- "No advertising trackers. We don't sell data."
- "Guests: your progress stays on your device until you make an account."
- "You can download or delete your data at any time."

Then sections:
1. **What we collect and why**, as a table: data · why · how long.
   - Guest progress (on your device; and an anonymous id on our server) · to continue your check and build your plan · 30 days after your last answer.
   - Email · sign-in and the messages you choose · while you have an account.
   - Answers, plan, results · the product itself · while you have an account.
   - Payment details · handled by the payment provider; we store only the receipt · as tax law requires.
   - Contact messages · to reply · [period].
   - First-party usage events (list from the README) · to see if the product works · [period].
2. **Who else sees it**: hosting (Vercel), database and sign-in (Supabase), payment (Stripe or Paddle, once chosen), email sending (once chosen). Name each with its role and where data is stored.
3. **Cookies and storage**: only what is needed for sign-in and guest progress, so no cookie banner is needed under that rule (to be confirmed by the lawyer for each market).
4. **Your rights**: download, correct, delete; how to ask; reply time.
5. **Children**: not for under-16s (age to confirm).
6. **Changes**: dated log at the bottom.
7. **Contact**: the support address and the company's legal name and address.

## `/terms`

Summary box:
- "Readyline is independent and not affiliated with Salesforce."
- "We never promise you will pass."
- "One payment gives 12 months of access to one exam. Nothing renews."
- "Refunds: 14 days, if you started fewer than two mocks."
- "Our questions are for your own study. Copying or sharing them is not allowed."

Then sections: who we are · your account · what you get and for how long · payment and tax · refunds (link to `/refunds`) · fair use (no scraping, no sharing accounts, rate limits) · content and accuracy (we check, we correct publicly, the exam is Salesforce's) · trademarks (Salesforce names belong to Salesforce; used only to name the exams) · ending an account · liability · governing law · changes (dated).

## Never

- No pre-ticked consent boxes anywhere on the site.
- No "by visiting this site you agree to…" banner.
