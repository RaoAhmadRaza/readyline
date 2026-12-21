# 9. Study guide overview

**Job:** the front door of the free study guide for one exam. Show every section and topic, how much each matters, and where this learner should start.

**URL:** `/exams/[exam]/guide`. Prebuilt; the "start here" mark is added after load from this device's result.
**Arrives from:** exam page, result, plan "Read" tasks, header, search.
**Goes to:** a guide section (screen 10).

Open to everyone, so it also brings visitors from search (spec §4).

## Content, top to bottom

### 1. Top band
- Cloud background with `<Sky tone="…" />`.
- Breadcrumb: "Exams / B2C Commerce Developer / Study guide".
- Eyebrow (mono): "STUDY GUIDE · FREE".
- H1: "B2C Commerce Developer study guide".
- Sub-line: "One page per exam section, written from the official documentation. Each topic ends with a quick check."
- Meta line (mono, slate): "4 sections · [n] topics · last checked [date]". Numbers come from the content, never typed by hand.

### 2. Your starting point (only if this device has a check result)
- A pale blue strip: "From your check: start with **Application development** (≈ 13 marks at risk)." Button: "Open it →".
- Without a result: "Not sure where to start? The 10-question check ranks the sections for you." Button: "Take the check" (navy outline).

### 3. Sections
One card per section, ordered by exam weight (largest first). On desktop a 2-column grid; on phones one column.

Each card:
- Weight badge: "53 % OF THE EXAM" in mono on navy, plus "≈ 32 questions".
- Section name (Cabinet Grotesk 28 px).
- One-line summary of what the section tests (written per exam).
- Topic list: the first 5 topics as links (straight to `…/guide/[section]#[topic]`), then "+ 4 more".
- Footer: reading time ("≈ 40 min read", computed from word count at 220 words per minute) and "Last checked [date]".
- If this device has a result: a small tag "≈ 13 at risk" (tangerine dot) or "0 at risk" (mint dot), and the top one gets "Start here".
- Whole card links to the section page.

### 4. How to use the guide
Three short rows with icons:
- "Read a topic, then try its quick check."
- "Missed a practice question? Its explanation links to the exact topic."
- "Want drills and reviews? They're in a free account." (link to how accounts work on `/pricing`)

### 5. Notice
- "Written by Readyline from Salesforce's public documentation. Independent, not affiliated with Salesforce." Links to the method page.

## States

| State | What changes |
|---|---|
| A section not written yet | Card shows "Coming soon" in place of topics; not a link. The overview never pretends a section exists |
| Content updated after a release | "Updated for [release name]" chip on that card |

## Search

- Title: "B2C Commerce Developer study guide: every exam section, free | Readyline".
- Structured data: BreadcrumbList; each section page is its own indexable page.

## Never

- No sign-up wall on any guide page.
- No copied text from Salesforce docs beyond short quotes with a link.
