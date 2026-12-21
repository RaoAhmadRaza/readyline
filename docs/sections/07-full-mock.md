# Build brief: Readyline section 7, "60 questions. 105 minutes. No pause." (for a coding agent)

Build the full-mock section that follows section 6, to the same award-level standard. Match the attached reference image (Mock_Exam_Progress_Dashboard.png). Where this brief and the image disagree, this brief wins.

Everything is built in code (the mock panel, the grid, the timer, the sheet, the dialog, the clouds). When you are done, output an Asset Request (format at the end). This section is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Lcd, Clouds, Grain and AnswerOption components.
Tokens: cloud #F3F8FF (background) · white (panel) · navy #032D60 · cyan #8ED0FF (clouds at 45%, dividers) · chartreuse #A6E9C5 · tangerine #FF6A3D · tangerine tint #FFF1EB · slate #4A5B78 · grey outline #C9D3E0.
2. Fixes to the reference image (the grid must match the warning)

The image shows about 33 blank squares but the warning says "3 blank · 5 flagged", and only 4 squares are flagged. Use a consistent review-before-submit moment instead:

State	Squares	Count
Flagged (tangerine)	07, 14, 23, 27, 52	5
Blank (outlined)	33, 46, 59	3
Answered (navy)	everything else	52
Current (chartreuse ring)	23 (a flagged question the learner went back to)	—
The header reads "Question 23 of 60".
The timer reads 00:21:40 (time remaining near the end) and counts down live.
The warning reads "3 blank · 5 flagged", which is now true.
3. Layout (desktop 1440, ~900px tall, cloud background)
Background: cloud #F3F8FF, with 2 cyan clouds at 45% (top-left of centre, bottom-left). Film grain at 3%.
Left column (cols 1–4), vertically centred:
eyebrow: JetBrains Mono 30px slate: "FULL MOCK · PAID";
<h2>: display clamp(56px, 5.6vw, 88px), navy, three lines: "60 questions." / "105 minutes." / "No pause.";
body: General Sans 500, 30px, slate, max 26ch: "Same rules as the real exam. Refresh or lose Wi-Fi and you're back on the same question.";
new: a demo link under the body (General Sans 600, 22px, navy, underlined): "Try it: drop the connection ⚡" (see §6.3);
new: keyboard hint chips (JetBrains Mono 18px, white chips with a grey outline): "← → ↑ ↓ move" "Enter open" "F flag".
Right: the mock panel (cols 5–12), white, 28px radius, deep soft shadow, 40px padding:
Header row:
"Question 23 of 60": display 48px, navy;
at the right, a chartreuse pill timer with navy DSEG7 56px "00:21:40";
next to it, an eye icon with "hide" in JetBrains Mono 24px slate.
A 2px cyan divider.
Grid: 6 rows × 10 columns of 86×56px squares, 12px gap, 12px radius, JetBrains Mono 700, 30px numbers "01"–"60":
answered: navy fill, white number;
flagged: tangerine fill, navy number;
blank: white fill, 2px grey outline, navy number;
current: an extra 4px chartreuse ring, offset 2px.
Legend: a navy dot "Answered", a tangerine dot "Flagged", an outlined dot "Blank" (JetBrains Mono 24px slate).
A 2px cyan divider.
Footer row:
a warning chip (tangerine tint fill, 2px tangerine border, a navy alert triangle, General Sans 800 32px navy: "3 blank · 5 flagged");
text links in JetBrains Mono 22px navy, underlined: "Go to blank" "Go to flagged";
a navy pill "Submit" in white display 34px.
4. State model (data/mockDemo.ts, one reducer)
ts
type Sq = { n: number; state: "answered" | "flagged" | "blank"; answer?: number; correct: boolean };
{
  squares: Sq[60],                 // from §2; `correct` is precomputed so a submit gives 47/60
  current: 23,
  timeLeft: 1300,                  // seconds (00:21:40), ticks down
  clockHidden: false,
  connection: "online" | "offline" | "reconnecting",
  phase: "taking" | "confirm" | "submitted"
}
Precompute correct: 47 of the 60 are true. All 3 blanks count as wrong. Flagged answers are a mix. The final score must be 47/60, matching sections 4 and 5.
The warning chip and the legend counts are always derived from state.
5. Components

MockSection.tsx (shell, scroll, demo controls) · MockPanel.tsx · MockTimer.tsx · QuestionGrid.tsx · GridSquare.tsx · QuestionSheet.tsx (the in-panel bottom sheet) · SubmitDialog.tsx (in-panel, not a browser dialog) · ConnectionBanner.tsx · KeyHints.tsx · reused Lcd, Clouds, Grain, AnswerOption.

6. Motion
6.1 Entrance and scroll
Heading: the eyebrow types in; the h2 reveals line by line (SplitText, masked, yPercent 110→0, stagger 0.12 per line); the body words fade up; the demo link and the hint chips pop (stagger 0.06).
Panel: rises y 60→0 with opacity and rotateX 8°→0 (perspective: 1800px), 0.9s, out. Then the header text and the timer slide in.
Grid "exam in progress" scrub (desktop, no pin): from the panel top at 85% of the viewport to the panel centre at 50%, scrub 0.6:
all squares start blank;
as you scroll, they turn answered in number order (a navy fill wipe from the bottom, stagger by index);
the flagged squares flip to tangerine (rotateY 0→180 with a colour swap at 90°) as the wave passes them;
the 3 blanks stay outlined;
at 100%, the chartreuse current ring draws around 23 (DrawSVG on an SVG rect) and the warning chip slides in from the left (x −20→0) with one shake;
the timer starts ticking once the scrub completes.
The first user interaction kills the scrub (ScrollTrigger.kill() and set the final state) so it never fights the user.
Parallax: clouds y −20 / −50; the panel y +30 → −30 relative to the text.
6.2 Grid and panel micro-interactions
Square hover/focus: lifts y −3 and scales to 1.06, with a tooltip: "Q14 · flagged", "Q33 · blank", "Q08 · answered".
Keyboard: the grid is a roving-tabindex role="grid". Arrows move the focus ring (the chartreuse current ring slides between squares with Flip, 0.25s). Enter opens the question sheet. F toggles the flag on the focused square (it flips colour, and the counts and the warning update with a number roll).
Click a square:
the current ring slides there;
the header digits roll ("Question 23" → "Question 33");
the QuestionSheet slides up inside the panel (yPercent 100→0, 0.45s, power3) over the bottom 62% of the grid. The sheet contains:
a sample question (use the cartridge-path question from section 2; for every square the content is the same demo question with the number swapped);
four AnswerOption rows (reasons hidden; this is a mock, so no feedback);
a "Flag" toggle chip (tangerine when on);
"◀ Prev" / "Next ▶";
"Back to grid".
Choosing an answer marks the square answered: when the sheet closes, the square fills navy with a wipe. Toggling the flag updates the square.
Esc or "Back to grid" closes the sheet.
"Go to blank" / "Go to flagged": each click moves the current ring to the next square of that type (it wraps around), with the ring travelling along a curved path between the squares (MotionPath, 0.4s). The header updates.
Timer:
ticks every second; the colons blink at 1Hz;
at 5:00 remaining (simulate a jump with Alt+click on the timer, for demo), the pill pulses tangerine once and a small toast says "5 minutes left";
when it reaches 0:00 it auto-submits (spec: "the mock submits itself").
"hide": the eye icon morphs to an eye-off icon (DrawSVG / MorphSVG). The timer digits collapse into a thin chartreuse progress line that still shrinks with the time left. Clicking again restores the digits.
Submit:
Submit → confirm phase: a dialog card scales in over the panel (0.95→1, with a backdrop of white at 70%), showing "You have 3 blank and 5 flagged questions." (the numbers come from state), a navy outlined button "Review blanks" (closes the dialog and runs "Go to blank") and a navy pill "Submit anyway".
"Submit anyway" → submitted phase:
the squares flip in a diagonal wave (stagger from the top-left, amount 0.9) to reveal results: correct = chartreuse with a navy check, wrong = white with a 2px tangerine outline and a tangerine ✕;
the legend crossfades to "Correct" / "Wrong";
the header becomes an LCD-style "47/60" (count-up);
the footer becomes the line "Mock 2 done. Two in a row at 45+." with a chartreuse pill "See the verdict ↑", which smooth-scrolls to section 4's Verdict step;
a "Reset demo ↺" link restores everything.
Panel tilt (fine pointer): ±2° toward the cursor (quickTo), with the shadow shifting opposite.
6.3 "Drop the connection" demo (illustrates the spec's server clock)
Clicking "Try it: drop the connection ⚡" → offline: a navy banner slides down inside the panel's top edge: "Connection lost. Your answers are saved. The clock is still running." with a pulsing tangerine dot. The grid dims to 85%. The timer keeps counting down. The link text changes to "Bring it back".
Clicking it again (or after 4s) → reconnecting: the banner shows a spinner, "Reconnecting…", for 0.8s.
→ online: the banner turns chartreuse, "Back on question 23. 00:20:58 left." (the live values), then slides away after 2.2s. The grid brightens. The current ring does one pulse.
An aria-live="polite" region announces each state change.
6.4 Idle loops (in view only)

The timer ticks; the warning chip's alert icon gives a subtle 0.6s wiggle every 8s; the clouds drift x ±30px over 50–70s; the current ring breathes (scale 1 → 1.04, 2s).

6.5 Reduced motion

No scrub: the grid shows the final state from §2. No flips, wipes, travel paths or tilt. The timer still ticks (no colon blink). The sheet, the dialog, submit (results shown instantly), hide-clock and the connection demo all still work, using opacity fades only.

7. Responsive
1024–1279: grid squares shrink to 72×50; the panel takes 8 columns.
768–1023: the text sits on top and the panel is full width below; squares 64×46.
<768:
the panel is full width with 20px padding;
the grid becomes 5 columns × 12 rows (squares 56×44, 8px gap);
the header wraps: "Question 23 of 60" on line 1, then the timer and hide on line 2;
the footer stacks: warning chip, then the links, then a full-width Submit;
the QuestionSheet becomes a full-panel overlay;
no hint chips on touch devices; no tilt or parallax; tap targets ≥ 44px.
8. Accessibility
<h2>. The grid follows the ARIA grid pattern. Each square's accessible name includes its number and state ("Question 14, flagged"). The current square has aria-current="true".
The timer has an aria-label that updates at most once a minute (no per-second announcements); the 5-minute warning is announced.
The sheet and the dialog trap focus and return it to the triggering square on close.
The connection banner and the submit results are announced politely.
Focus rings: 3px chartreuse with a 2px navy offset. Contrast uses token pairs only (navy on tangerine and navy on chartreuse both pass).
9. Performance
No images. 60 squares are cheap DOM; animate only transform and opacity (colour changes happen via the class swap at the flip midpoint).
One timer interval (requestAnimationFrame plus drift correction from Date.now()), paused off-screen and when the tab is hidden. Resume from the real elapsed time so the countdown stays honest.
CLS 0: the panel has a fixed height per breakpoint; the sheet and the dialog overlay inside it.
10. Acceptance checklist
[ ] Matches the reference layout at 1440, with the corrected grid (5 flagged, 3 blank, current 23) and the timer at 00:21:40, ticking.
[ ] The scroll scrub fills the grid in order, the first interaction kills it, and reverse scrolling works before that.
[ ] Keyboard navigation, F to flag, Enter to open, and the sheet answers update the grid and the warning live.
[ ] Go to blank / flagged travel and wrap; hide clock works; the 5-minute toast works.
[ ] Submit → confirm → results wave → 47/60 → "See the verdict ↑" scroll; reset works.
[ ] The connection demo: offline (clock keeps running) → reconnecting → online with live values.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 7":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.
B. Optional assets: only if they would clearly improve the section. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must say to attach the hero reference image for style consistency, and end with the negatives: no text, no logos, no extra objects, no drop shadow.
C. Data check: print the final grid map (answered / flagged / blank / correct) and confirm that a submit produces 47/60, matching sections 4 and 5.

## Where the build differs from this brief

- **Sizes follow the reference image.** Ten 86px squares need a 1,048px panel, but columns 5–12 give about 900px, and at 1024 the brief's 72px squares need 908px. Squares are 76×52 at 1440 and scale with the screen. The header and footer text shrink to match.
- **A flagged question without an answer also counts as blank.** Otherwise flagging a blank would hide it from the warning just before a submit.
- **The score stays 47/60 whatever the visitor answers**, because section 4 shows 47 for Mock 2.
- **Data lives in `src/components/mock/mockDemo.ts`**, not in `data/`, as the parallel-session rules ask.
- **The clock uses a timer aimed at each full second**, not an animation frame loop. It counts to a fixed moment, so it is right after a pause.
- **The ring slides with a plain GSAP tween instead of Flip.** Only its position changes. The eye's slash is CSS instead of MorphSVG.
- **Result squares keep their number** beside the check or cross.
- **On phones the question and the dialog follow the screen**, because the panel is taller than the screen.
- Tablets and phones play the filling grid once by themselves instead of tying it to the scroll.
- **Home and End go to the ends of the row**, and with Ctrl to question 1 and 60, as the ARIA grid pattern does.
