# 16. Not found, error, offline

**Job:** when something goes wrong, say what happened in one sentence and offer one way forward. Never a dead end.

Spec layout for these states: an illustration, one sentence, one action. The illustration is optional (a Hairline line figure later); the message must make sense without it.

## 404: Not found (`not-found.tsx`)

- Cloud background with a quiet `<Sky tone="…" />` band.
- Small LCD tile in DSEG7: "404".
- H1: "This page isn't here."
- One line: "It may have moved when an exam was renamed."
- **Primary action**: "Go to the exams" (mint) → `/exams`.
- Secondary links: "Home", "Study guides".
- If the URL looks like an old exam name, the server redirects (301) to the right exam page before this screen is ever shown. Unknown old names are logged so we can add redirects.
- Returns HTTP 404 (not 200), and is not indexed.

## Something broke (`error.tsx`)

- Same layout, LCD tile shows "ERR".
- H1: "Something went wrong on our side."
- One line: "Your answers are safe." (true: they are saved on selection, screen 1).
- **Primary action**: "Try again" (re-renders the failed part).
- Secondary: "Go home".
- A short error id in mono ("Ref: 7f3a2c") that support can look up; details are logged on the server, never shown to the learner.

## Offline

Not a page; a slim bar at the top of app screens (check, result, plan):
- Navy bar, white text: "You're offline. Your answers are kept and will be checked when you're back."
- Disappears with "Back online" (mint, 2 s) when the connection returns, and queued answers and reports are sent.
- Public pages (exam, guide, trust) already loaded keep working for reading.

## Maintenance (only if ever needed)

- H1: "We're updating Readyline." One line with the expected end time, only if known. No countdown.

## Never

- No jokes that blame the learner, no stack traces, no raw error codes as the main message.
