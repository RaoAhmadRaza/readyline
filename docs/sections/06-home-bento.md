Build brief: Readyline section 6, "Every day starts with three answers" (for a coding agent)

Build the home-screen bento section that follows section 5, to the same award-level standard. Match the attached reference image (Three-Answer_Home_Dashboard.png). Where this brief and the image disagree, this brief wins.

Everything is built in code (cards, LCD, checkboxes, week strip, clouds, sticker). When you are done, output an Asset Request (format at the end). This section is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Lcd, Sticker, Clouds and Grain components.
Tokens: navy #032D60 (background) · cloud #F3F8FF (cards) · cyan #8ED0FF (the "weak" card and the eyebrow, large text only on navy) · chartreuse #D6FF3D · tangerine #FF6A3D · white · paleBlue #E3EFFF · slate #4A5B78 · lcdBg #B9C4A6 · lcdInk #1F2A14.
2. Fixes to the reference image
"Setup 58%" must read "Setup 57%", to match sections 4 and 5 (8 of 14 Setup questions over two mocks).
Week strip logic: days after "today" can't already be studied. Set today = Sat:
Wed, Thu, Fri and Sat are filled;
Mon and Tue are empty (rest days);
Sun is in the future, shown with a dashed, dimmed outline;
Sat gets a chartreuse "today" ring.
3. Layout (desktop 1440, ~900px tall, navy background)
Background: navy, with 3 flat clouds in #0A3B78 (top-right, left-middle, bottom-centre). Film grain at 4%.
Eyebrow: JetBrains Mono 36px, cyan: "YOUR HOME SCREEN".
<h2>: display clamp(56px, 6.4vw, 104px), white, one line on desktop: "Every day starts with three answers."
Bento grid (CSS grid, 3 columns of 1.15fr / 1fr / 1fr, 2 rows, 24px gap, 28px card radius, soft deep shadows):
A "What do I do today?" (column 1, spans both rows, cloud fill):
title: display 52px, navy;
three checklist rows (General Sans 600, 34px, navy) with 52px rounded checkboxes (2px navy border; checked = chartreuse fill with a navy check):
"6 reviews" (checked)
"20 Setup questions"
"Read: Cartridge paths"
a chartreuse pill, full width, 88px tall, display 40px: "Start today's plan".
B "Am I ready?" (column 2, row 1, cloud fill):
title: display 46px navy;
four 72px dots: three chartreuse, one tangerine;
label: JetBrains Mono 30px slate: "3 of 4 rules".
C "What is still weak?" (column 3, row 1, cyan fill):
title: display 46px navy;
a tangerine pill with navy display 44px: "Setup 57%";
JetBrains Mono 30px slate: "Needs 60%".
D LCD (column 2, row 2, cloud fill):
an LCD panel "312/400" (DSEG7, 84px, with a ghost-segment layer);
label: JetBrains Mono 30px slate: "questions attempted".
E Week (column 3, row 2, cloud fill):
day labels: JetBrains Mono 26px navy: "Mon" "Tue" "Wed" "Thu" "Fri" "Sat" "Sun";
seven 52px rounded squares under them (state as in §2);
label: JetBrains Mono 30px slate: "studied this week".
Sticker: chartreuse pill, navy JetBrains Mono 700 30px, rotated −6°, on card A's top-left corner: "no guilt, no streak shaming".
4. State model (data/homeDemo.ts, one React state for the whole bento)
ts
{
  tasks: [
    { id: "reviews", label: "6 reviews", done: true,  adds: 0  },
    { id: "setup",   label: "20 Setup questions", done: false, adds: 20 },
    { id: "read",    label: "Read: Cartridge paths", done: false, adds: 0 },
  ],
  attempted: 312, total: 400,
  rules: [ {n:1, met:true, text:"Two mocks in a row at 45+"},
           {n:2, met:true, text:"Both made of unseen questions"},
           {n:3, met:false, text:"No section under 60%"},
           {n:4, met:true, text:"Latest mock under 14 days old"} ],
  weak: { section: "Setup", pct: 57, correct: 8, of: 14, needs: 9 },
  week: { today: "Sat", studied: ["Wed","Thu","Fri","Sat"], future: ["Sun"] }
}

The cards are linked (see §6.3). Practising never changes the mock-based readiness. That is deliberate and honest.

5. Components

HomeBentoSection.tsx (shell, the Flip story, state) · TodayCard.tsx · ReadyDotsCard.tsx · WeakCard.tsx · AttemptedCard.tsx · WeekCard.tsx · reused Lcd, Sticker, Clouds, Grain.

6. Motion
6.1 Scroll story: "phone becomes home screen" (desktop ≥1024 with a fine pointer)
Start state: the five cards are laid out as a mobile home screen, stacked in one column (A, B, C, D, E at a small scale), inside a thin white phone outline (an SVG rounded rect, 2px, white at 40%, with a notch). The phone is centred under the heading.
Scrubbed: pin the section for 80vh, scrub 0.8. Use GSAP Flip (capture the stacked layout, then the bento layout; Flip.fit / Flip.from driven by scroll progress):
the phone outline fades out and scales to 1.4;
the cards fly from their stacked phone positions to their bento cells, with a stagger of 0.06 in progress terms and a slight rotation (±3°) mid-flight that lands at 0;
the card contents scale up with them;
the sticker slaps on at 85% progress (spring).
Heading (before the scrub):
the eyebrow types in (TextPlugin, 0.5s);
the h2 reveals (SplitText lines + chars, masked, yPercent 110→0, stagger 0.012);
the word "three" gets a chartreuse underline scribble (DrawSVG) after the reveal.
When the cards land (each card's own entrance plays once, as it settles):
A: the checklist rows slide in (x −16→0, stagger 0.08), the "6 reviews" check draws, and the button pops;
B: the dots pop in one by one (scale 0→1, back.out(2), stagger 0.12); the fourth lands tangerine with a small shake and starts its pulse ring;
C: the pill counts 0→57 and its fill wipes left→right in tangerine;
D: the LCD flickers, then counts 000→312 (steps-style roll);
E: the day squares fill one by one Wed→Sat (scale 0.6→1, chartreuse), and the Sat "today" ring draws (DrawSVG).
Without pin (<1024, touch, or reduced data): skip the phone. The cards enter in a stagger (y 40→0, opacity, 0.08 apart) with the same per-card entrances.
6.2 Micro-interactions
Cards (hover, desktop):
lift y −6 with a deeper shadow;
a 2px chartreuse inner border fades in;
a subtle 3D tilt toward the cursor (±3°, perspective: 1200px, quickTo).
A, checklist (click / Space on a row):
checking a row: the box fills chartreuse (scale 0.8→1, pop), the check draws (DrawSVG 0.25s), and the label gets a hand-drawn strikethrough (an SVG path drawn left→right, navy at 50%), with the text fading to 60%;
unchecking reverses all of this.
A 4px chartreuse progress bar at the bottom of card A fills by tasks done (1/3 → 2/3 → 3/3).
A, button:
magnetic (max 10px); the arrow appears on hover; a navy 6% sweep; press scales to 0.97;
when all three tasks are done, it morphs (Flip on its label) into "Done for today ✓";
a small line appears under it: "See you tomorrow.";
8 chartreuse sparks burst from the button. No confetti.
B, dots:
hover/focus on a dot shows a tooltip with its rule, "Rule 1: Two mocks in a row at 45+" … "Rule 3: No section under 60%. Not met." (tangerine heading);
clicking a dot smooth-scrolls to section 5 (#rules) and opens that rule's row;
the tangerine dot has a slow pulse ring (1 → 2.2 scale, fading, 1.8s loop).
C, weak pill:
hover shows "8 of 14 correct · 1 more to reach 60%";
clicking shows a chartreuse link chip under it, "Do 20 Setup questions →", which also checks task 2 when clicked (see the link-ups below).
D, LCD: hover makes the digits flicker once, and a tooltip shows "312 of 400 practice questions".
E, week:
hover on a studied day: "Wed · 45 min";
hover on an empty past day: "Rest day. Your plan moved, nothing lost.";
hover on the future day: "Tomorrow";
the today ring pulses gently.
Sticker: on hover it peels (rotate −6 → 0, scale 1.05); on click it wobbles.
6.3 Link-ups between cards (the demo feeling)
Check "20 Setup questions" (A):
D's LCD rolls 312 → 332 (0.6s, digit roll);
C's subline crossfades to "Practice is going well. Your next mock decides." The pill stays tangerine at 57%, because readiness only changes with mocks. A tiny info icon on C explains: "Readiness counts mocks, not practice."
Uncheck it: both changes revert.
Check all three:
the today square (Sat) gets a small chartreuse sparkle;
E's label briefly changes to "4 days this week" for 2s, then reverts. It is a count of study days, never a streak.
A small "Reset demo ↺" link appears under the bento after any change.
An aria-live="polite" region announces "Task done: 20 Setup questions. 332 questions attempted."
6.4 Idle loops (in view only)

The clouds drift x ±30px over 50–70s; the tangerine dot pulses; the today ring breathes; every ~10s one LCD digit flickers subtly.

6.5 Reduced motion

No pin and no Flip story: the bento shows in its final layout. No counting, drawing, sparks or tilts. Checklist toggles and the link-ups still work, with instant changes and opacity fades.

7. Responsive
1024–1279: the bento keeps 3 columns; type scales down about 12%; the pin stays, with a shorter scroll length (60vh).
768–1023: no pin. 2 columns: A spans the full first row; B and C in row 2; D and E in row 3.
<768: a single column in the order A, B, C, D, E (exactly the "phone layout"). The h2 wraps to 3 lines. The week squares shrink to 36px with 2-letter day labels ("Mo"…"Su"). Tooltips become tap-to-show. No tilt or parallax. Tap targets ≥ 44px.
8. Accessibility
<h2>. The checklist is real checkboxes with labels. The dots are a list with text status ("Rule 3, not met"), and each is a button/link to its rule.
The week strip is a list of days with a status in text ("Wednesday, studied 45 minutes"; "Monday, rest day"; "Sunday, upcoming").
LCD values are mirrored in visually hidden text.
Focus rings: 3px chartreuse with a 2px navy offset. Cyan is used on navy for large text only.
9. Performance
No images. Flip state is captured once on mount and on resize (debounced).
Use will-change only during the Flip scrub. Pause the loops off-screen. CLS 0: the bento container has a fixed height at each breakpoint; the Flip story animates inside it.
10. Acceptance checklist
[ ] Matches the reference at 1440, with Setup 57% and today = Sat in the week strip (Sun future, Mon and Tue rest).
[ ] The phone → bento Flip scrub is smooth both ways; the per-card entrances play once.
[ ] Checklist toggles, the progress bar, the "Done for today" state and the link-ups (LCD 312→332, C's subline, readiness unchanged) all work; reset works.
[ ] Dot tooltips and the cross-links to section 5 work; the week tooltips are correct.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 6":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.
B. Optional assets: only if they would clearly improve the section. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must say to attach the hero reference image for style consistency, and end with the negatives: no text, no logos, no extra objects, no drop shadow.
C. Data check: print the numbers used (Setup 57%, 8 of 14, 312→332 of 400, the study days) so the user can confirm they match sections 4 and 5.
