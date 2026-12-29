---
updated: 2026-12-29
eyebrow: "Method"
title: "How we make questions, and how we decide you're ready."
summary: "Every rule the rest of the site relies on, in one place."
---

## Who writes and checks {#who}

::who::

## Every question's path {#steps}

::steps::

Nothing is published with one pair of eyes. An expert in the exam's subject checks every draft, then a second person checks it again before it goes live. Each published question has a date when it is due for a recheck, and a question that no longer matches Salesforce is retired.

## Automatic checks {#checks}

Our build runs these checks on the whole question bank. A question that fails one is not published.

::checks::

## Original means original {#original}

Nobody may submit questions remembered from a real exam. Authors confirm this in writing. If one gets in, it is removed.

> Sites selling "real exam questions" break Salesforce's rules and can cost you your certification. We never use them.

## Points at risk {#points-at-risk}

After the check, we rank the exam's sections by the marks they could cost you, not by your score in each.

::risk-table::

You scored lower in {lowSection}, but {highSection} carries far more questions, so it costs you more marks. Ranking by percentage alone would send you to the smaller section first.

::formula::

## Missed questions {#reviews}

A question you miss comes back {reviewDays} later. Each right answer moves it to the next gap. A wrong answer sends it back to {wrongResetsTo}. Missing a day only moves the dates; nothing is lost and nothing is added.

## How the plan is built {#plan}

- Days you set to 0 minutes are rest days.
- Weak sections come first, in points-at-risk order.
- Missed questions return on their review dates.
- {mocks} full mocks go in the final {mockWindowDays} days, or up to two days sooner if they don't fit, on days with at least {mockMinutes} minutes.
- The last two days are light: reviews only.
- The plan never asks for more new questions than we have written. When a section runs out, that time goes to reading and reviews.
- If you're short of time, the plan says so. It counts on {minutesNeeded}. With no exam date, it plans for {targetWeeksNoDate}.

## When we say ready {#ready}

We say "ready" only when all four are true:

- Your last {mocksInRow} full mocks in a row each scored at least {readyLines}: {marginPoints} points above the pass mark.
- Every section scored at least {sectionMinPct}% across those {mocksInRow} mocks.
- Neither mock repeated questions you had already seen.
- The latest of them is under {freshDays} days old.

We never say "you will pass".

These numbers change only when real results justify it, with a note in [Updates](/updates).

## Why mocks stay unseen {#pools}

Mock questions are kept apart from practice and the check, so a mock score measures what you know, not what you remember.

`{pools}`

## Does it work? {#results}

What we measure:

- How many guests finish the 10-question check.
- How many learners come back the next day.
- How many missed questions get cleared in review.
- Reported errors per 100 questions, and how fast we fix them.
- How many learners told us their exam result.

We'll publish how many "ready" learners passed once enough people have told us, with the number of answers beside it.

::results::
