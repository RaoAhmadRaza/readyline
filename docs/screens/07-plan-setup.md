# 7. Plan setup

**Job:** two questions, under a minute: when is the exam, and how much time is free on each weekday. That is all the plan needs.

**URL:** `/exams/[exam]/plan`. App screen, no clouds.
**Arrives from:** the result's "Build my study plan", the continue banner.
**Needs:** a finished check for this exam (the plan ranks sections by its points at risk). Without one, the page shows "Your plan starts from the 10-question check" and a button to the check.
**Goes to:** plan preview (screen 8).

## Layout

One white card, max width 640 px, centred on cloud. Top bar like the check: "← Back to my result" on the left, "YOUR PLAN · STEP 1 OF 2" in mono in the centre.

### Question 1: "When is your exam?"
- Label (Cabinet Grotesk 28 px): "When is your exam?"
- Hint (slate 15 px): "Booked or just a target. You can change it any time."
- **Native date field** (`<input type="date">`), 56 px tall, full width on phones. Min: tomorrow. Max: 1 year from today.
- **Checkbox: "No date yet"**. Ticking it disables and clears the date field. The plan then assumes a target and says so (see screen 8).
- Under the field, once a date is chosen: "34 days from today" in mono, navy.

**Validation (on leaving the field and on submit, never while typing):**
| Input | Message |
|---|---|
| Empty and "No date yet" unticked | "Pick a date, or tick 'No date yet'." |
| Today or earlier | "Pick a date from tomorrow on." |
| More than a year away | "Pick a date within the next 12 months. Access lasts 12 months." |
| Within 7 days | Not an error. A tangerine note: "That's close. We'll build the best short plan we can." |

### Question 2: "How much time do you have each day?"
- Label: "How much time do you have each day?"
- Hint: "Be honest, it's better to plan less and do it."
- **Seven rows, Monday to Sunday** (week starts on the learner's locale). Each row: day name on the left, and a segmented choice on the right: `0 · 15 · 30 · 45 · 60 · 90 · 120+` minutes. Built as a Base UI radio group per day, so arrow keys move within a day and Tab moves between days.
- Defaults: none selected. Shortcut buttons above the rows: "Same every weekday" (copies Monday to Tue–Fri) and "Weekends off" (sets Sat and Sun to 0).
- Live total under the rows: "≈ 4 h 30 min a week".
- On phones each row's choice becomes a native `<select>` (seven segments do not fit in 375 px).

**Validation:**
| Input | Message |
|---|---|
| A day left empty | "Choose a time for Thursday (0 is fine)." Focus moves to Thursday |
| All seven at 0 | "Choose at least one day to study." |

### Bottom
- **"Build my plan →"** (mint, full width on phones, sticks to the bottom).
- Under it, slate 14 px: "No account needed to see it."
- Time zone is taken from the browser and shown in small text: "Times in Asia/Karachi · change". "Change" opens a native select of time zones.

## Behaviour

- Answers are saved on this device as they change, so going back loses nothing.
- Submitting builds the plan on the server from: exam, check result, date (or no date), minutes per weekday, time zone, today. Builds in under 1 s; the button shows a spinner meanwhile.
- Keyboard: Enter on the last field submits. Every control is reachable by Tab in reading order.

## States

| State | What changes |
|---|---|
| Plan already built on this device | Fields prefilled; button reads "Update my plan" |
| Server error | "We couldn't build your plan. Try again." Answers stay filled in |
| JavaScript off | The form still posts; native date input and selects work |

## Never

- No email field here. The account offer comes after they see the plan.
- No pre-ticked options and no default that quietly assumes a lot of time.
