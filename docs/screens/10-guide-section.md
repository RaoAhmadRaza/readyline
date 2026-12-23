# 10. Study guide section

**Job:** a comfortable reading page for one exam section, split into topics. Each topic explains one idea and ends with a quick check, so every practice miss has somewhere to go.

**URL:** `/exams/[exam]/guide/[section]`, topics as anchors: `…/guide/application-development#controllers-and-routes`. Prebuilt.
**Arrives from:** guide overview, explanation panels ("Read: Cartridge paths →"), plan "Read" tasks, search.
**Goes to:** previous/next section, the check, pricing.

Almost no motion (CLAUDE.md §8: "Comfortable reading. Almost no motion"). No clouds after the top band.

## Layout

```
Desktop (≥ 1024 px)
┌──────────────┬───────────────────────────────────────┐
│ CONTENTS     │  H1 Application development           │
│ (sticky)     │  53% of the exam · ≈ 32 questions     │
│ ● Controllers│                                       │
│ ○ ISML       │  ## Controllers and routes            │
│ ○ Hooks      │  The idea ...                         │
│ ○ ...        │  [quick check card]                   │
│              │  ## ISML templates ...                │
└──────────────┴───────────────────────────────────────┘
   260 px             reading column, max 68 characters (≈ 680 px)
```

On phones the contents become a "Contents" button under the H1 that opens a bottom sheet (Base UI Dialog) with the topic list; the current topic is marked.

## Content, top to bottom

### 1. Section header
- Breadcrumb: "Exams / B2C Commerce Developer / Study guide / Application development".
- Eyebrow (mono): "SECTION 4 OF 4".
- H1 (Cabinet Grotesk 48 px / 32 px phone): "Application development".
- Facts line (mono): "53 % of the exam · ≈ 32 of 60 questions · [n] topics · ≈ 40 min read · checked [date]".
- If this device has a result: pale blue strip "≈ 13 marks at risk in your check. Start with the first topic."

### 2. Contents (left column, sticky)
- Topic list; the topic in view is marked with a filled dot and bold text (updated on scroll with an IntersectionObserver, not a scroll listener).
- Topics whose quick check was answered on this device show a small ✓ or ✗.
- Under the list: "Print this section" (opens the print view; print-friendly CSS, no extra PDF file).

### 3. Each topic (repeats)
Every topic has the same parts, in this order (spec §4 lists the first five):

1. **H2 topic title**, with an anchor link icon on hover/focus ("Copy link to this topic").
2. **The idea**: 2–4 short paragraphs. General Sans 18 px, line height 1.65, navy, max 68 characters per line.
3. **When to use it**: a short list.
4. **Easy to mix up**: pale blue box with a "≠" icon. "Cartridge path (Business Manager, per site) ≠ `dw.json` (upload credentials)."
5. **Worked example**: for B2C, a code block in the editor style (`#021F45`, mono 15 px, line numbers, copy button "Copy code" → "Copied"); for Sales, a short scenario in a bordered box. Plain-language explanation under it, step by step.
6. **Quick check**: one question card (screen 1) without "I don't know", the progress bar or a next button. After checking, the explanation shows as usual. The answer is kept on this device (for the ✓/✗ in the contents) and does not count towards points at risk.
7. **Sources**: "Official documentation: [page title] ↗" one per line, and "checked [date]".

Between topics: 64 px of space and a hairline rule.

### 4. End of section
- "Practise Application development" (mint): for guests it opens a small panel explaining "Practice needs a free account: 10 questions a day free, all of them with full access." with "Create a free account" and "Not now". (The guest asked for practice, so offering the account here is an answer, not a push.)
- Previous / next section cards: "← Data management" / "Setup →" with their weights.
- "Found a mistake? Report it" (opens the report dialog with the topic's id).

## Typography for reading

- Body 18 px desktop, 17 px phone; headings Cabinet Grotesk; inline code in mono on pale blue with 4 px radius.
- Links underlined, sky on white.
- Lists with 8 px between items. No justified text. Hyphenation off for code words.
- Respects the learner's browser text size; layout holds at 200 % zoom.

## States

| State | What changes |
|---|---|
| Arrived from an explanation link | Lands on the topic anchor; the topic title gets a 2 s pale blue highlight (none with reduced motion) |
| Topic updated after a release | "Updated [date] for [release]" note under the title, linking to `/updates` |
| Topic not written yet | Not listed. The section shows only finished topics |

## Search

- Title: "Application development: B2C Commerce Developer study guide | Readyline".
- Each topic heading has a stable id, so search engines and explanations can link to it.
- Structured data: BreadcrumbList, Article (author = Readyline, dateModified = last checked).

## Never

- No sign-up wall, no blurred paragraphs.
- No auto-playing anything, no scroll-jacking, no animation beyond the highlight.
