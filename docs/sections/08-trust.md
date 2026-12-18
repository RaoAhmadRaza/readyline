# Build brief: Readyline section 8, "Written by people. Checked every release." (for a coding agent)

Build the trust section that follows section 7, to the same award-level standard. Match the attached reference image (Public_Changelog_and_Question_Standards.png). Where this brief and the image disagree, this brief wins.

Everything is built in code (table, changelog card, release timeline, sticker). When you are done, output an Asset Request (format at the end). This section is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, TextPlugin, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Sticker and Grain components.
Tokens: chartreuse #D6FF3D (background) · navy #032D60 (all text, rules, dark pills) · cloud #F3F8FF (the changelog card) · cyan #8ED0FF (the "public" chip) · tangerine #FF6A3D (the in-review dot) · white · slate #4A5B78 (secondary text inside the card).
On chartreuse, all text is navy. No white text on chartreuse.
2. Layout (desktop 1440, ~920px tall)
Background: chartreuse. Film grain at 3%. No clouds in this section except the cloud-shaped sticker.
Left column (cols 1–6):
eyebrow: JetBrains Mono 34px navy: "HOW WE MAKE QUESTIONS";
<h2>: display clamp(56px, 6vw, 100px), navy, line-height 0.92, three lines: "Written by people." / "Checked every" / "release.";
spec table: 4 rows × 2 columns, 64px rows, 3px navy rules top/bottom and between rows, with a 3px navy vertical divider after column 1 (30% width). The labels are JetBrains Mono 800, 30px caps; the values are JetBrains Mono 500, 28px:
"WRITTEN BY" — "Certified B2C developers"
"CHECKED BY" — "A second expert, every question"
"SOURCE" — "Linked official documentation"
"NEVER" — "Questions remembered from a real exam"
a navy pill button, 84px tall, white display 40px: "Read the method →".
Right column (cols 7–12):
Changelog card: cloud fill, 36px radius, a soft shadow (navy at 18%), 44px padding.
Title: "Changelog" (display 60px navy) with a cyan pill chip "public" (JetBrains Mono 26px navy).
Three rows separated by 2px slate lines at 40%: date (JetBrains Mono 700, 30px navy) and entry (JetBrains Mono 500, 30px navy):
"9 Dec" — "#B2C-0142 option reason clarified"
"2 Dec" — "Winter '27 release rechecked"
"28 Nov" — "12 Setup questions added"
Link: "See all corrections →" (General Sans 800, 34px navy, 3px underline).
Sticker: a white cloud-shaped sticker, navy display 38px, two lines "every fix / is public", rotated −8°, overlapping the card's top-right corner.
"RELEASE WATCH": label in JetBrains Mono 36px navy, then three pills (64px tall, General Sans 800, 30px):
navy pill with white text: "Summer '26 ✓"
navy pill with white text: "Winter '27 ✓"
white pill with navy text and a tangerine dot: "Spring '27 · in review"
3. Data (data/trust.ts)
ts
export const specRows = [
  { k: "WRITTEN BY", v: "Certified B2C developers",
    more: "Named authors with the credential they write for." },
  { k: "CHECKED BY", v: "A second expert, every question",
    more: "Nothing is published with one pair of eyes." },
  { k: "SOURCE", v: "Linked official documentation",
    more: "Every question links the page it's built from, with the date checked." },
  { k: "NEVER", v: "Questions remembered from a real exam",
    more: "Authors confirm this in writing. If one slips in, it's removed." },
];
export const changelog = [
  { date: "9 Dec", id: "#B2C-0142", text: "option reason clarified",
    before: "dw.json sets the cartridge path.",
    after: "dw.json holds upload settings, not the site path.", affected: "Rescored for 0 learners" },
  { date: "2 Dec", text: "Winter '27 release rechecked",
    detail: "60 B2C questions checked · 2 updated · 0 retired" },
  { date: "28 Nov", text: "12 Setup questions added",
    detail: "Setup practice pool: 28 → 40" },
];
export const releases = [
  { name: "Summer '26", state: "done", note: "Rechecked · 3 questions updated" },
  { name: "Winter '27", state: "done", note: "Rechecked · 2 questions updated" },
  { name: "Spring '27", state: "review", note: "Release notes are out. We recheck before it goes live." },
];

The #B2C-0142 entry deliberately points back to section 2's cartridge-path question, so the site tells one connected story. All of these numbers are sample content.

4. Lifecycle strip (new, small, under the table on desktop)

A single row showing the spec's question status path as small navy-outlined chips joined by a 2px navy line: "Draft" → "Expert check" → "Second check" → "Published" → "Recheck due" → "Retired". The "Published" chip is filled navy with white text.

Caption under it in JetBrains Mono 20px: "Nothing is published with one pair of eyes."

5. Components

TrustSection.tsx (shell, background flood, scroll) · SpecTable.tsx · LifecycleStrip.tsx · ChangelogCard.tsx · ChangelogEntry.tsx (expandable, with a before/after diff) · ReleaseWatch.tsx · reused Sticker, Grain.

6. Motion
6.1 Background "flood" (scroll, desktop and tablet)
As the section enters, the chartreuse background floods up from the bottom edge: a clip-path of inset(100% 0 0 0) → inset(0), scrub 0.6, between the section top at 100% and 60% of the viewport, over the previous section's cloud colour.
The leading edge is a soft wave (an SVG path morphing from a wave to a flat line, using MorphSVG or two path states) for a playful liquid feel.
Reduced motion: none; the section is simply chartreuse.
6.2 Entrance (trigger: section top at 60%)
t	Element	Animation
0.00	Eyebrow	types in (TextPlugin 0.6s)
0.15	h2	SplitText lines + chars, masked; yPercent 110→0, stagger 0.015
0.85	Scribble	a navy hand-drawn underline under "people." (DrawSVG 0.6s); the one scribble in this section
0.40	Table	the rules draw first (horizontal lines scaleX 0→1 from the left, stagger 0.06; the vertical divider scaleY 0→1). Then each row's label appears, the value types in (TextPlugin, 0.03s per char, max 0.7s), and a small navy ✓ stamps in at the far right of the row (scale 1.6→1, rotate −12→0, back.out(2.5)), like an approval stamp. Stagger 0.18 per row. The NEVER row stamps a ✕ instead of a ✓
1.40	Lifecycle	the line draws left→right; the chips pop along it (stagger 0.06); the "Published" chip fills navy last
0.30	Card	rises y 60→0, rotate 2→0, 0.9s, out
0.70	Card title	"Changelog" fades in; the "public" chip pops
0.90	Entries	print in oldest first (28 Nov, then 2 Dec, then 9 Dec). Each new entry drops in at the top and pushes the older ones down (Flip, 0.45s, power3), with its date flickering in like a log timestamp. Final order: newest on top, as in the reference
1.60	Link	the underline draws in
1.20	Sticker	slap-on: from y −60, rotate −35, scale 1.3 → rest; spring
1.50	Release watch	the label types in; a 3px navy timeline line draws through the pill centres (behind them), left→right; the pills pop in sequence; on the two done pills the ✓ draws (DrawSVG); on the review pill the tangerine dot pops and starts pulsing
6.3 Micro-interactions
Table rows (hover / focus):
the row inverts: a navy fill sweeps in from the left (clip-path, 0.3s), and the text turns chartreuse;
the row's more text slides in under the value (height via the grid-rows trick) in JetBrains Mono 20px;
on mobile, tap to toggle.
The NEVER row's hover adds a small "✕" stamp wobble.
Lifecycle chips (hover): a tooltip with a one-line description, e.g. "Recheck due: after each Salesforce release, or when learners report it."
Changelog entries (click / Enter): each row is a disclosure button that expands (Flip, 0.35s):
#B2C-0142 shows a mini diff: a "Before" line with a tangerine "−" marker and the text struck through (the strike draws left→right), an "After" line with a chartreuse-highlighted "+" marker, and the affected line in slate. A link "See question 1 ↑" smooth-scrolls to section 2;
the other entries show their detail line;
one entry is open at a time;
the chevron rotates 90°.
"public" chip: tooltip: "Anyone can read it. No account needed."
Release pills (hover / focus):
the pill lifts y −3;
a tooltip shows its note;
the review pill's tangerine dot pulses faster on hover.
Buttons and links:
"Read the method →": magnetic (max 10px); the arrow slides +6; on hover, a chartreuse 12% sweep runs across the navy pill; press scales to 0.97; links to /method.
"See all corrections →": the underline retracts right and redraws from the left on hover, and the arrow nudges; links to /corrections.
Sticker: on hover it peels (rotate −8 → 0, scale 1.06, a bigger shadow); on click it wobbles.
Pointer parallax (fine pointer): the card ±8px, the sticker ±14px, the table ±2px.
6.4 Idle loops (in view only)

The tangerine review dot pulses (a ring 1→2.2, fading, 1.8s). That's it: this section stays calm, since it's about trust.

6.5 Reduced motion

No flood, typing, stamps, printing or drawing: render the final state. The row inverts, entry expands, diff and tooltips still work, with opacity fades only.

7. Responsive
1024–1279: two columns kept; the table values go down to 24px; the lifecycle strip wraps onto 2 lines.
768–1023: single column. Order: heading → table → lifecycle → button → changelog card → release watch.
<768:
h2 clamp(48px, 12vw, 64px);
the table becomes stacked label/value pairs (label on top), keeping the rules;
the lifecycle becomes a horizontal scroll-snap row;
the changelog dates sit above their entries;
the release pills wrap, and the timeline line is hidden;
the sticker is smaller (0.75);
the flood still runs (lighter: no wave morph);
tap targets ≥ 44px.
8. Accessibility
<h2>. The spec table is a real <table> with <th scope="row">; the extra detail is an expandable region per row.
Changelog entries are <button aria-expanded> with a region. The diff uses <del> and <ins>.
The release pills are a list with a text status ("Spring '27, in review").
Tooltips are reachable on focus.
Focus rings: 3px navy with a 2px white offset (on chartreuse).
Contrast: navy on chartreuse, navy on cloud and white on navy all pass AA.
9. Performance
No images. One clip-path scrub for the flood (GPU-friendly). Pause the dot pulse off-screen. CLS 0: reserve the expanded heights inside fixed containers, or animate with Flip without moving the outer layout.
10. Acceptance checklist
[ ] Matches the reference at 1440 (layout, type, pills, sticker), plus the new lifecycle strip.
[ ] The flood scrubs both ways; the table stamps (NEVER gets ✕); the entries print oldest-first and settle newest-on-top.
[ ] Row inverts with more detail; the #B2C-0142 diff and its link to section 2; the other entries expand; one open at a time.
[ ] Release timeline, ✓ draws, pulsing review dot, tooltips.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 8":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.
B. Optional assets: only if they would clearly improve the section. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must say to attach the hero reference image for style consistency, and end with the negatives: no text, no logos, no extra objects, no drop shadow.
C. Content check: list every claim in data/trust.ts (author credentials, review steps, changelog numbers, release statuses) so the user can replace the sample content with real data before launch.

## Where the build differs from this brief

- **Sizes follow the reference image.** The brief's 28px values and 64px rows are pixels of the 1672px image, so they scale with the screen. "Questions remembered from a real exam" has to share its row with the stamp, so the values are set at 22 units.
- **The flood moves instead of being clipped**, and the wave flattens by scaling. It looks the same and costs less to draw. It starts half a screen up, because the rest of its path would be below the window.
- **Each part of the entrance starts when it comes into view.** One timeline from "section top at 60%" would play the release watch before anyone could see it. The order and timing inside each part follow the brief.
- **The log prints with transforms and the rows open with CSS grid**, not Flip. No list item changes its place in the page.
- **Room for one open row and one open entry is reserved on desktop**, so nothing below moves. On phones they push the page down, after a tap.
- **On phones the heading runs from 38 to 64px.** At 48px "Written by people." is wider than a 375px screen.
- General Sans stops at weight 700 and JetBrains Mono is loaded at 700, so the brief's 800 becomes 700.
- "Expert check", "Second check" and the other lifecycle bubbles had no text in the brief. The texts in `src/data/trust.ts` are drafts.
- `/method` and `/corrections` do not exist yet.
