# Build brief: Readyline section 4, "See it work, start to finish" (for a coding agent)

Build the product-tour section that follows section 3, to the same award-level standard. Match the attached reference image (See_It_Work__Verdict_Dashboard.png), which shows the final step, 06 Verdict. You must also build the five earlier steps from this brief, in the same card frame and visual language.

Everything is built in code: the tabs, the dashboard card, the charts, the LCDs, the calendar and the clouds. All numbers are real DOM text. When you are done, output an Asset Request (format at the end). This section is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse from earlier sections

Use the same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Draggable, InertiaPlugin, TextPlugin, Lenis). Reuse the tokens, fonts, lib/motion.ts eases (out, pop, spring, soft) and the Lcd, Sticker, Clouds, Grain and AnswerOption components.

Tokens: sky #0B5FD9 · navy #032D60 · cloud #F3F8FF · cyan #8ED0FF (the section background) · chartreuse #D6FF3D · tangerine #FF6A3D · white · paleBlue #E3EFFF · slate #4A5B78 · track grey #D9E1EC · lcdBg #B9C4A6 · lcdInk #1F2A14.

Fonts: display Cabinet Grotesk Extrabold · UI General Sans · mono JetBrains Mono · LCD DSEG7 Classic.

2. Data fixes (important: the reference image's numbers don't add up)

The site's ready rules count sections over the two mocks together. One mock has 7 Setup, 7 Working with a site, 14 Data management and 32 Application development questions, so two mocks have 14 / 14 / 28 / 64. Percentages must be achievable from those totals, and the section scores must add up to the two mock scores. Use these numbers everywhere in this section:

	Mock 1	Mock 2	Both mocks	%
Total score	46/60	47/60	93/120	—
Application development			52 of 64	81%
Data management			21 of 28	75%
Setup			8 of 14	57% (needs 9 of 14 for 60%)
Working with a site			12 of 14	86%
Chart: Mock 1 is plotted at 46 and Mock 2 at 47, both above the ready line (45). The LCD reads 47/60.
Verdict: rules 1, 2 and 4 are met; rule 3 fails because Setup is at 57%.
3. Layout (desktop 1440, the section content ~920px tall)
Background: cyan #8ED0FF, with 3 white flat clouds at 45% opacity (top-left, top-right, bottom-right) and film grain at 3%.
Title (<h2>): centred, display clamp(56px, 6.4vw, 100px), navy: "See it work, start to finish."
Tab bar: a centred row of six pills, 64px tall, General Sans 700 28px. Inactive tabs are white with navy text and a soft shadow. The active tab is navy with white text, and a 14px chartreuse dot sits 12px under the active tab. Labels: "01 Check" "02 Plan" "03 Drill" "04 Clear misses" "05 Mock" "06 Verdict".
Dashboard card: 1440 − 2×40 wide, 560px tall (fixed height, so steps never shift the layout). White body, a cloud-white header strip (80px) holding a mono 30px navy context label, 28px radius and a deep soft shadow.
The body is split into three columns (30% / 36% / 34%) by 2px cyan dividers.
"Example" sticker: sky-blue fill, white display 30px, rotated −8°, overlapping the card's top-right corner. It stays on every step: the data is sample data.
4. The six steps (data/demoSteps.ts; each step = header label + three columns)
01 Check
Header: "B2C COMMERCE DEVELOPER · 10-QUESTION CHECK"
Left: LCD panel "6/10"; under it, slate "Early estimate after 10 questions".
Middle: mono title "POINTS AT RISK"; four rows with chartreuse-on-navy LCD chips and names, ranked "−10 Application development" (tangerine dot) · "−4 Setup" · "−3 Data management" · "−1 Working with a site". (Same numbers as section 2.)
Right: navy bold 30px "Application development is costing you the most."; slate "Start there."; chartreuse pill "Build my plan →".
02 Plan
Header: "B2C COMMERCE DEVELOPER · YOUR PLAN"
Left: two read-only "input" rows (label in mono slate, value in navy bold): "EXAM DATE" "24 Jan 2027" · "STUDY TIME" "45 min weekdays · 90 min weekends".
Middle: mono title "NEXT 14 DAYS"; a 2×7 grid of day tiles (Wed 17 Dec onward), each with a day label and a small block coloured by type:
chartreuse = drill
cyan = reviews
navy = mock
empty = rest

Pattern: drills on most days, reviews on alternating days, no mocks in the first 14 days. Legend under the grid: "Drill" "Reviews" "Mock".

Right: LCD "39" with the label "days to go"; navy "Mocks start 10 Jan."; slate "Missed a day? The plan moves, no guilt."; chartreuse pill "Add to calendar".
03 Drill
Header: "B2C COMMERCE DEVELOPER · DRILL · APPLICATION DEVELOPMENT"
Left: mono "SET SIZE" and a 3-segment control "10 / 20 / 30" (20 active, navy); under it, LCD "7/20" and "in this set".
Middle: a compact question, "Which method adds data after the base controller runs?", with four AnswerOption rows in their compact size: "server.append" (correct), "server.prepend", "server.replace", "server.extend". Shown in the revealed state: "server.append" chartreuse with "Correct ✓".
Right: a progress ring (chartreuse arc on a track grey ring) at 6 of 7 with the centre text "6/7"; label "correct so far"; a link card "Missed one? Read: Controllers and routes →".
04 Clear misses
Header: "B2C COMMERCE DEVELOPER · REVIEWS"
Left: a big LCD "6" with the label "due today".
Middle: mono title "MISSED QUESTIONS"; four rows, each with a short question stub (navy, 1 line) and a schedule chip:
"Cartridge path order" — chip "Day 1" (cyan)
"isdecorate vs isinclude" — chip "Day 3" (cyan)
"superModule lookup" — chip "Day 7" (navy, white text)
"Page Designer regions" — chip "Cleared ✓" (chartreuse)
Right: navy bold 30px "1 · 3 · 7 days."; slate "Right at day 7 clears it. Wrong goes back to day 1."; chartreuse pill "Start 6 reviews".
05 Mock
Header: "B2C COMMERCE DEVELOPER · MOCK 2"
Left: a chartreuse pill timer with navy LCD "01:12:40"; under it, a slate mono list: "60 questions" "105 minutes" "no hints" "clock never pauses".
Middle: a mini 6×10 grid of numbered squares (answered navy, flagged tangerine, blank outlined, current square with a chartreuse ring), the same pattern as the site's mock section.
Right: a tangerine-outlined chip "3 blank · 5 flagged"; links "Go to blank" "Go to flagged"; a navy pill "Submit".
06 Verdict (the reference image, with the data from §2)
Header: "B2C COMMERCE DEVELOPER · MOCK 2"
Left:
LCD panel "47/60";
a line chart with y-axis ticks 30–60 (mono, navy), x labels "Mock 1" "Mock 2", points at 46 and 47 joined by a navy line;
a chartreuse horizontal line at 45 with a chartreuse tag "Ready 45";
a dashed slate line at 39 with a light-cyan tag "Pass 39".
Middle: mono title "SECTIONS · BOTH MOCKS"; four rows with a name, a rounded bar on a track-grey track and a percentage. A vertical dashed navy marker at 60% runs through all the bars, labelled "60%" at the top.
"Application development" 81% (chartreuse)
"Data management" 75% (chartreuse)
"Setup" 57% (tangerine bar, and the percentage in tangerine)
"Working with a site" 86% (chartreuse)
Right:
a big tangerine pill with navy display 56px "Not yet";
navy bold 34px "Rule 3: Setup is under 60%";
slate 30px "Everything else is on track.";
a chartreuse pill "Do 20 Setup questions →".
5. Components
SeeItWorkSection.tsx — section shell, title, mode switch (pin / autoplay), scroll triggers.
StepTabs.tsx — ARIA tablist with a shared sliding active pill and dot (Flip).
DemoCard.tsx — the fixed-height frame: header label, three-column body, "Example" sticker, step transition orchestration.
steps/CheckStep.tsx, PlanStep.tsx, DrillStep.tsx, ReviewsStep.tsx, MockStep.tsx, VerdictStep.tsx — each exports a enter(tl) function that adds its own entrance tweens to a passed timeline, plus a reset().
charts/ScoreChart.tsx (SVG), charts/SectionBars.tsx, charts/ProgressRing.tsx (SVG).
WhatIfSetup.tsx — the draggable Setup bar (see §6.4).
6. Motion
6.1 Two modes (a config flag; default pin on desktop)
pin (≥1024px with a fine pointer):
The section pins once its title reaches 8% from the viewport top.
The scroll length is 6 steps × 55vh. ScrollTrigger progress maps to the step index, with snap to each step (duration 0.3–0.6s, power2.inOut).
Clicking a tab scrolls to that step's position (Lenis scrollTo, 0.9s).
A thin chartreuse progress line under the tab bar fills with overall progress.
autoplay (tablet/mobile, or when the flag is set):
No pin. When the card is 60% in view, it starts at 01 and advances every 4.5s.
The active tab shows a fill sweep (a navy-tinted bar inside the pill, scaleX 0→1 over 4.5s).
It stops permanently on 06 Verdict. Hover or focus pauses it; any click or swipe stops it.
In both modes, keyboard tab changes work instantly.
6.2 Section entrance (before pin / autoplay starts)
t	Element	Animation
0.00	Title	SplitText words + chars, masked; yPercent 110→0, stagger 0.015, 0.9s, out
0.30	Tabs	y 20→0, scale 0.9→1, opacity, stagger 0.05, pop
0.50	Card	y 60→0, opacity, rotateX 10°→0 (perspective: 1800px), 1.0s, out
0.90	Sticker	slap-on: from y −60, rotate −40, scale 1.3 → rest; spring
1.00	Step 01	its enter timeline
6.3 Step transitions (any step → any step, 0.55s total)
Tabs: the active navy pill and chartreuse dot slide to the new tab (Flip, 0.45s, power3.inOut). The dot makes a small hop (y −6 → 0).
Header label: rolls vertically (old text out up, new text in from below, 0.3s).
Outgoing columns: children fade and move y −12, stagger 0.03, 0.25s.
Incoming columns: run the new step's enter timeline (below).
The card body keeps a fixed height: no layout shift.
Going backwards reverses the directions (y +12 out, −16 in).
6.4 Per-step enter timelines (each ≤ 1.4s)
Check: LCD flicker, then a count 0→6. Rows slide in, stagger 0.08, and each LCD chip scrambles before landing. The tangerine dot pops and starts its pulse. The right-column text: SplitText lines fade up. The button pops.
Plan: the input rows type in (TextPlugin). Day tiles flip in (rotateX −90→0, stagger 0.03 in grid order); the coloured blocks then fill (scaleY 0→1). The "39" LCD counts down from 99. The button pops.
Drill: the segmented control thumb slides to "20". The LCD counts 0→7. The options appear and the correct one fills with a wipe and its check draws. The progress ring arc draws (DrawSVG 0→6/7) while the centre count goes 0→6. The link card slides in from x +20.
Clear misses: LCD 0→6. Rows enter. Each chip "travels": "Day 1" → "Day 3" → "Day 7" morph-roll on the last row, ending with the bottom row's chip morphing into "Cleared ✓" (a chartreuse fill wipe and a spark burst). The right text appears, then the button.
Mock: the timer starts ticking live (every second; the colon blinks). The grid squares fill in order, stagger 0.008: answered navy first, then the flags flip to tangerine, then the current ring pulses. The warning chip shakes once. The Submit button pops.
Verdict (the showpiece, ~1.4s):
LCD: segment flicker, then a count 00→47.
Chart: axes draw (DrawSVG), the ready line draws left→right in chartreuse, the pass line draws dashed, the "Ready 45" and "Pass 39" tags slide in from the right, the Mock 1 point pops at 46, the connecting line draws, and the Mock 2 point pops at 47.
Bars: the 60% marker draws top→bottom, then each bar grows from 0 (stagger 0.1, power3.out) while its percentage counts up. The Setup bar grows in chartreuse, overshoots slightly toward 60%, falls back to 57%, and its colour morphs chartreuse → tangerine as it settles below the marker. Its percentage turns tangerine.
Verdict: the "Not yet" pill stamps in (scale 1.6→1, rotate −8→0, opacity, 0.35s, back.out(2.5), plus a 2px card shake). "Rule 3…" types in. "Everything else is on track." fades. The button pops, then starts a gentle magnetic idle.
6.5 Micro-interactions
Tabs:
hover lifts y −2 and deepens the shadow;
focus-visible shows a 3px chartreuse ring with a 2px navy offset;
keyboard arrows move between tabs, and Home/End jump to the first/last;
in pin mode, focusing a tab scrolls to its step.
Chart (Verdict):
hovering a point shows a tooltip, "Mock 1 · 46/60 · 5 Dec" / "Mock 2 · 47/60 · 12 Dec";
hovering the ready line shows "Two mocks in a row at 45+ (rule 1)";
hovering the pass line shows "Official pass mark: 39 of 60".
Section bars (Verdict): hovering a row shows a tooltip with the raw counts: "52 of 64 correct", "21 of 28", "8 of 14 correct · needs 9", "12 of 14".
"Not yet" pill:
hover/focus opens a mini popover listing the four rules (✓ ✓ ✗ ✓), with rule 3 in tangerine;
click pins the popover open; Esc closes it.
"What if?" on the Setup bar (the key interaction):
A small chartreuse hint chip near the Setup bar: "Drag Setup →". It wiggles once after the Verdict enter finishes.
The Setup bar's end gets a round handle. It uses Draggable (x, bounded to the track) with snap to the achievable values 7/14 (50%), 8/14 (57%), 9/14 (64%), 10/14 (71%) … up to 14/14 (100%).
While dragging, the percentage updates live, and the bar colour flips to chartreuse once it is ≥ 60%.
When released at ≥ 60%:
the "Not yet" pill flips (rotateX 0→90, swap, 90→0) into a chartreuse "Ready" pill;
the rule text changes to "All four rules met.";
the subline changes to "This is a demo. Real readiness takes real mocks.";
the button changes to "See how booking works →";
a small burst of 10 chartreuse spark lines plays from the pill.
Dragging back below 60% restores "Not yet".
A "Reset ↺" link appears while it's modified.
Keyboard: the handle is a role="slider" with aria-valuemin/max/now/text ("Setup 57 percent, 8 of 14"). Arrow keys step through the snap values.
An aria-live="polite" region announces "Verdict: Ready" / "Verdict: Not yet, Setup is under 60%".
Buttons:
magnetic (max 10px, desktop only);
the arrow slides +6 on hover;
a navy 6% sweep runs across on hover;
press scales to 0.97;
links are placeholders (e.g. /exams/b2c-commerce-developer#drill?section=setup).
Plan day tiles: hover shows "Wed 17 · Drill · App dev · 45 min".
Drill set size: clicking 10 / 20 / 30 slides the thumb and re-runs the LCD count.
Mock grid: hovering a square shows "Q14 · flagged".
Sticker: on hover it peels; on click it wobbles.
Pointer parallax (fine pointer): the card tilts ±2.5° toward the cursor, and the clouds move ±10px.
Idle loops (in view only): clouds drift x ±30px over 50–70s; the tangerine dot pulses on the Check step; the timer ticks on the Mock step; the Verdict button has a subtle 3s breathing scale (1 → 1.02).
6.6 Reduced motion

No pin and no autoplay: show 06 Verdict by default, with the tabs clickable and instant content swaps (opacity only). No counting, drawing, stamping, scrambles or sparks: render the final values. The "What if?" slider still works, with instant state changes.

7. Responsive
1024–1279: the card keeps three columns; type scales down about 12%; the pin stays.
768–1023: no pin, autoplay mode. The tabs become a horizontally scrollable row with scroll-snap, and the active tab scrolls into view. The card body becomes two rows: left + middle side by side, right below. Card height grows to auto, but it is locked to the tallest step (measure on mount) to avoid shifts.
<768: autoplay mode, plus a horizontal swipe between steps on the card (Draggable / Observer with inertia). The columns stack vertically. The chart takes the full width. The section bars stay. The "What if?" handle grows to 44px. Tab labels shrink to "01" … "06" plus a short word. No parallax.
8. Accessibility
One <h2>. The tabs follow the ARIA tabs pattern, and each step panel is a tabpanel.
In pin mode, scrolling does not announce changes; tab clicks and key presses do.
Every chart has a visually hidden text table with the same numbers. The progress ring and the bars have aria-labels.
Focus rings everywhere. Contrast uses token pairs only (all pass WCAG AA). Tangerine is used as a fill or bar colour, and the "57%" tangerine text sits on white (check it is ≥ 3:1 for large text, or darken it to #E5532A for small text).
9. Performance
No images. All SVG and DOM.
Each step's components mount once and stay in the DOM (hidden with visibility + inert when inactive), so transitions don't re-mount.
Build the timelines lazily when a step is first shown. Use will-change only during tweens. Pause the timers and loops off-screen. CLS 0.
10. Acceptance checklist
[ ] The Verdict step matches the reference layout at 1440, with the corrected numbers from §2 (chart 46 → 47, Setup 57%, AppDev 81%, Data 75%, Site 86%).
[ ] All six steps are built, with entrances, and transitions work forwards and backwards.
[ ] Pin mode: scroll maps to steps with snapping, clicking a tab scrolls, and the progress line fills. Autoplay mode: advances, pauses, and stops at Verdict.
[ ] The "What if?" drag snaps to achievable values, flips to Ready at ≥ 60%, and resets. It works by keyboard and announces the change.
[ ] Tooltips, popover, magnetic buttons, sticker and parallax all work.
[ ] Reduced motion, keyboard-only and screen-reader passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 4":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.
B. Optional assets: only if they would clearly improve the section. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must say to attach the hero reference image for style consistency, and end with the negatives: no text, no logos, no extra objects, no drop shadow.
C. Data check: print the final numbers used in all six steps, so the user can confirm they match the rest of the site (especially Setup 57% and mock scores 46/47).

---

## Where the build differs from this brief

- **Plan calendar starts Wed 16 Dec, not "Wed 17".** 17 December 2026 is a Thursday, and 24 January 2027 is 39 days after the 16th.
- **Chart ticks run every 5 points from 30 to 60**, so the scale is even. The reference image skips 55.
- Section data and code live in `src/components/see-it-work/`, as the parallel-session rules ask, not in `data/`.
- **A tab click scrolls with GSAP's ScrollToPlugin, not Lenis.** `SmoothScroll` doesn't share its Lenis instance, and it belongs to the whole page.
