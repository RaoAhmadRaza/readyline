# 15. Report a question (dialog)

**Job:** let anyone, guest or not, tell us a question or guide topic is wrong in under 30 seconds, and get a real reply.

**Opens from:** "Report" on every question card (screen 1), "Report it" at the end of guide sections (screen 10), and the contact page.
**Built with:** Base UI Dialog. On phones it is a bottom sheet; on desktop a centred dialog 560 px wide. It never covers the question text on desktop: it opens to the side of the card when there is room (≥ 1280 px), otherwise centred.

## Content

1. **Title**: "Report a problem with #B2C-0142". The reference code is filled in automatically, with the question's first line under it in slate so the learner knows what they are reporting.
2. **What's wrong?** (radio list, required):
   - "The marked answer is wrong"
   - "An explanation is wrong or unclear"
   - "It's out of date"
   - "The question is confusing"
   - "Typo or broken link"
   - "Something else"
3. **Tell us more** (textarea, optional except for "Something else", up to 1000 characters with a live count). Placeholder: "What do you think the right answer is, and why? A link helps."
4. **Email for our reply** (optional for guests, prefilled and hidden for signed-in learners): "Leave your email and we'll tell you what we found."
5. **Buttons**: "Send report" (mint), "Cancel" (text). Esc and the backdrop also cancel; if text has been typed, cancel asks inline "Discard your report?" with "Discard" / "Keep writing".

## After sending

- The dialog shows: "Thanks. A question checker will look at it. If it's wrong, we'll fix it, note it on the Corrections page, and rescore anyone it affected." Then "Done".
- With an email: "We'll reply to a***@gmail.com."
- The report button on that card changes to "Reported ✓" for this device.

## What is sent

Reference code, question version, the options in the order this learner saw them (so "C" means the same thing to us), the learner's chosen answer if any, reason, text, email if given, page URL, time. No other personal data.

## Errors and limits

| Case | Message |
|---|---|
| No reason picked | "Choose what's wrong." Focus moves to the list |
| "Something else" with no text | "Tell us what's wrong." |
| Offline / server error | "Couldn't send. Your report is kept; we'll send it when you're back online." (queued on the device) |
| Same question reported again from this device within 24 h | "You've reported this one already. We're on it." |
| Rate limit | 10 reports per hour per device (proposal) |

## Accessibility

- Focus moves into the dialog on open (to the first radio) and back to the Report button on close.
- The dialog has a label (its title) and description (the question's first line).
- Works fully by keyboard; Esc closes.

## Never

- No sign-in required to report.
- Reports never auto-publish. A person checks every one (spec §5).
