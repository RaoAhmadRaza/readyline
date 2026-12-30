# 8. Plan preview and the free account offer

**Job:** show the learner a real, dated plan built from their check, then offer a free account to keep it. This is the first and only place a guest is asked to sign up (spec, learner path step 4).

**URL:** `/exams/[exam]/plan/preview`. App screen, no clouds.
**Arrives from:** plan setup (screen 7), the continue banner.
**Goes to:** account creation (dialog on this page), or back to the guide / exam page.

## What "preview" means for a guest

The guest sees the **whole first week in full** and a **summary of the rest**. Nothing is blurred or hidden as a trick: the rest of the plan is summarised because a guest cannot follow it day by day without saved reviews, which need an account. Free accounts see everything (spec §6).

## How the plan is built (shown on screen in plain words, rules on the method page)

1. Days with 0 minutes are rest days.
2. Weak sections first, in points-at-risk order, with more time to bigger risks.
3. Missed-question reviews on their 1, 3 and 7-day dates.
4. The three full mocks in the final two weeks (up to two days sooner if they don't fit), on days with at least 105 minutes; if no such day exists, the plan says so.
5. The last two days before the exam are light: reviews only.
6. If the time available is short of what the plan needs, it says so and offers the best partial plan or a later date. The "minutes needed" figure is a proposal to tune with real learners, and the method page says so.

## Content, top to bottom

### 1. Summary card (navy panel, white text)
- Eyebrow, mono, cyan: "YOUR PLAN · B2C COMMERCE DEVELOPER".
- H1 (Cabinet Grotesk 40 px): "34 days. Application development first."
- Three facts in a row (mono labels, DSEG7 numbers): "EXAM 24 JAN", "4 H 30 A WEEK", "3 MOCKS".
- "No date yet" version: "Target: 6 weeks from today. Change it any time." with a "Set a date" link back to screen 7.

### 2. Time check (only when time is short)
- Tangerine-edged box: "This is tight. Your time covers about 70 % of what we'd plan. Two choices:" then two buttons: "Keep my date, focus on the biggest sections" and "Move my exam to [suggested date]". Choosing one rebuilds the plan in place. No guilt words.

### 3. Week 1 in full
A calendar strip of 7 day cards (horizontal scroll on phones, snap per card):

```
┌ Mon 21 ┐┌ Tue 22 ┐┌ Wed 23 ┐┌ Thu 24 ┐┌ Fri 25 ┐┌ Sat 26 ┐┌ Sun 27 ┐
│ 45 min ││ 45 min ││ Rest   ││ 45 min ││ 30 min ││ 90 min ││ Rest   │
│ Read:  ││ Drill  ││        ││ Drill  ││Reviews ││ Drill  ││        │
│ Contr- ││ App dev││        ││ Setup  ││ + drill││ Data   ││        │
│ ollers ││ 20 q   ││        ││ 10 q   ││ App dev││ mgmt   ││        │
└────────┘└────────┘└────────┘└────────┘└────────┘└────────┘└────────┘
```

- Each card: weekday and date (mono), minutes (DSEG7 small), then 1–2 tasks. Task types with an icon each: **Read** (guide topic, links to screen 10), **Drill** (section + number of questions), **Reviews** (missed questions due), **Mock**.
- Today's card has a navy outline and "Today".
- Rest days are pale blue with "Rest", never greyed out as failure.
- A guest can open the **Read** tasks now (the guide is free). **Drill** and **Reviews** tasks show a small note "Needs a free account" on tap, which opens the account offer.

### 4. The rest of the plan, summarised
- "Weeks 2–5" as a compact list, one line per week: "Week 2 · Application development and Setup · 4 h 30 · reviews on 3 days". The mock weeks are named: "Week 4 · Mock 1 on Sat 16 Jan".
- A small line chart is not used here; plain lines read faster.

### 5. The account offer
White card, mint left edge, placed right after week 1 on phones and in a sticky right column on desktop (from 1024 px):

- H2: "Keep this plan. It's free."
- What a free account adds, as a short ✓ list, true to spec §6:
  - "Your plan on any device, and it adapts when you miss a day"
  - "Missed questions come back after 1, 3 and 7 days"
  - "10 practice questions a day"
  - "Your check answers move into your account"
- **Email field** (`type="email"`, `autocomplete="email"`), label "Email".
- **"Send me a sign-in link"** (mint). Email sign-in: no password.
- Small slate text: "No card. No spam. We only email you about your plan, and you can turn that off." + links to Privacy and Terms.
- After sending: the card changes to "Check your email. We sent a link to a***@gmail.com. It works for 1 hour." with "Use a different email" and "Send again" (enabled after 30 s).
- Errors: "That email doesn't look right." (format, on submit) · "We couldn't send the email. Try again in a minute." (server) · rate limit: "Too many tries. Wait a few minutes." (5 per hour per email and per device, proposal).
- On first sign-in, the guest's check answers, result and plan are moved into the account, and the learner lands on their home screen. If the email already has an account, the guest data is merged (newer answers kept) and the plan replaces the old one only after a "Replace your saved plan?" choice.

### 6. Below
- "Add to my calendar" is for signed-in learners (spec: the plan "can be added to the learner's calendar"); for guests it is not shown.
- Text links: "Change my answers" (back to screen 7), "Read the study guide", "How the plan is built →" (`/method#plan`).

## States

| State | What changes |
|---|---|
| Exam in 7 days or fewer | Week strip shows only the days left; summary skipped; offer stays |
| No date yet | Target date 6 weeks out (proposal), clearly labelled as a target |
| Plan older than 7 days on a guest device | Banner: "This plan started on 14 Dec. Rebuild from today?" with "Rebuild" |
| Loading | Skeleton of the summary card and 7 day cards |

## Motion

- Day cards appear left to right, 40 ms apart (300 ms total). The offer card slides up 12 px after the cards (200 ms). None with reduced motion.

## Accessibility

- The week strip is a list of 7 items; each reads fully: "Monday 21 December, 45 minutes: read Controllers and routes."
- Horizontal scroll on phones is also reachable by keyboard (each card focusable) and shows the next card's edge as a hint.

## Never

- No blur or fake lock over the plan.
- No pre-ticked marketing box.
- No "only 3 spots left", no timers, no guilt about rest days.
