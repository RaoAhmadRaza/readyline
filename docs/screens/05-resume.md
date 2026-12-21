# 5. Continue your check

**Job:** a guest who closed the tab picks up exactly where they stopped, on the same device, without an account.

**Where it shows:**
- As a **banner** on the exam page, between the top band and question 1.
- As a **small card** on `/exams` inside that exam's card.
- On the **home page** hero, as one quiet line under "Try question 1" ("Continue your check: question 4 of 10 →"). Optional; build last.
- Opening `/exams/[exam]/check` directly with saved progress skips the banner and goes straight to the next unanswered question.

Progress is read from this device's storage after the page loads. The banner's space is not reserved on first visits, so for returning visitors it slides in once, above question 1 (only cause of movement on the page; it must appear within the first 500 ms or not animate at all, to keep layout shift under 0.1).

## Banner, check in progress

```
┌──────────────────────────────────────────────────────────────────┐
│ ▰▰▰▱▱▱▱▱▱▱  You're on question 4 of 10.                           │
│             Started 2 days ago on this device.                    │
│                                     [ Start over ]  [ Continue → ]│
└──────────────────────────────────────────────────────────────────┘
```

- White card, 1.5 px navy border at 20 %, radius 20 px, max width 760 px (same as the question card).
- Mini progress bar (the check's 10 segments, 4 px tall).
- Line 1, General Sans 18 px semibold: "You're on question 4 of 10."
- Line 2, slate 15 px: "Started 2 days ago on this device." (relative time; exact date on hover/focus).
- **"Continue →"** mint button. Goes to the next unanswered question.
- **"Start over"** text button. Two-step: first press changes it to "Tap again to start over" for 4 s, a second press clears this exam's check progress and reloads the page at question 1 of the check. No pop-up dialog.

## Banner, check finished

- Line 1: "Your check: **6 of 10**." Line 2: "Application development is costing you the most."
- Buttons: **"See my result →"** (mint), **"Build my plan"** (navy outline), and text button "Retake with new questions".

## Banner, plan started but not saved

- Line 1: "Your plan is ready to save." Line 2: "Exam on 24 Jan · 34 days to go."
- Buttons: **"See my plan →"** and "Save it free" (opens the account offer, screen 8).

## Rules

- **Expiry:** guest progress is kept for 30 days from the last answer (proposal), then cleared quietly. The banner never shows stale data older than that.
- **Exam version changed** (a check question was corrected or retired while the guest was away): finished answers stay; unfinished questions are swapped for their replacement, and the banner says "One question was updated since you started."
- **Several exams:** each exam page shows only its own progress.
- **Different device:** nothing to show; that is the honest limit of a guest, and why the plan screen offers an account.
- **Dismiss:** a small "×" hides the banner for this visit only; it returns next visit.

## Accessibility

- The banner is a `region` labelled "Your saved progress". It is not announced on load (it is not urgent); it is the first thing after the top band in reading order.

## Never

- Never use the banner to push sign-up before the plan step.
- Never claim progress is "saved to your account" for a guest.
