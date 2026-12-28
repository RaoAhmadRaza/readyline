# 23. Account and settings

**Job:** one simple page to change the exam, the look, and what the learner paid for. Nothing hidden.

**URL:** `/account` · **Who:** Minahil
**Arrives from:** the round initial in the menu.

## Layout

One column of cards, 760 px. On desktop, a small list on the left jumps to each card. Each row is a name, its value and one action.

1. **My exam**
   - Exam · B2C Commerce Developer
   - Exam date · Sunday 24 January 2027 · Change
   - Study days · 6 days a week · Change (opens the dialog from 22)
   - Time zone · Asia/Karachi · Change
   - Extra time in mocks · Off. "Turn this on if you have extra time in the real exam." Choices: none, +25%, +50%. **Proposal**
2. **How it looks**
   - Text size · Normal, Large, Larger. The page changes at once.
   - Less movement · follows the device, or always on.
3. **Access and receipts**
   - "Full access: B2C Commerce Developer. Ends 4 January 2028. It does not renew."
   - Receipts: date, amount, "View" (screen 28).
   - Refund: "You can ask for a refund until 18 January." with "Request a refund".
4. **Login**
   - Email · `ahmed@gmail.com` · Change (we send a link to the new address)
   - Log out · Log out on every device
5. **Delete my account**
   - A text button at the end, not a big red box.

## Dialogs

**Refund.** Says whether it is possible and why, using `src/config/refunds.ts`: within 14 days and fewer than two mocks started. Shows both facts: "Bought 10 days ago. 1 mock started." One optional question: "What went wrong?" Then "Request refund" → "Request sent. We reply within one working day."

**Delete.** Lists what goes: answers, plan, results, saved questions. Says what must be kept, if the law requires it (from the privacy page). Says access ends without a refund, with a link to refunds. The learner types their email to confirm. Buttons: "Delete my account" and "Keep my account". Focus starts on Keep.

## States

| State | What shows |
|---|---|
| Free account | "Free account. No card on file." with "See full access" |
| Refund no longer possible | The reason, not only a missing button: "You started 2 mocks, so a refund isn't possible." |
| Access ended | "Access ended on 4 January 2028. Your results stay here." |
| Saved | "Saved" beside the row for 2 seconds, announced politely |
| Couldn't save | The old value returns with "Couldn't save. Try again." |

## Images to make

Desktop, paid account; phone; the refund dialog (possible and not possible); the delete dialog; a states sheet (free account, saved, error, access ended).

## Not in this round

Message switches, dark mode, downloading data.

## Never

A hidden refund, "Are you sure you want to lose your progress?" tricks, or a survey that must be answered.
