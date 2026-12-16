# Build brief: Readyline section 2, "Every option explained" + "Ranked by points lost" (for a coding agent)

Build the section that sits directly under the hero, to the same award-level standard. It contains three parts: the ticker band, Row A (an interactive Question 1 in a phone) and Row B (an interactive points-at-risk ranking in a phone). Match the attached reference image (Every_Option_Explained_UI_Quiz.png). Where this brief and the image disagree, this brief wins.

Everything here is built in code: the phones, the screens, the clouds and the stickers are all DOM/SVG/CSS. The phone screens must be real, crisp, interactive UI, never images. When you are done, output an Asset Request (format at the end). If you need no image assets, say so, and list only optional ones with their prompts.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse from the hero build

Use the same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Observer, Lenis) and the same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Lcd, Sticker, Clouds and Grain components. Extend CloudScribble with an underline variant. If the hero isn't in this repo, recreate those pieces from the token list below.

Tokens (reminder)

sky #0B5FD9 · navy #032D60 · cloud #F3F8FF · cyan #8ED0FF · chartreuse #D6FF3D (buttons, correct; navy text) · tangerine #FF6A3D (weak / wrong; fills with navy text or dots, never body text on sky) · white · paleBlue #E3EFFF · slate #4A5B78 · lcdInk on navy screens = chartreuse #D6FF3D.

Fonts: display Cabinet Grotesk Extrabold (tracking −0.04em) · UI General Sans 500/600 · mono JetBrains Mono · LCD DSEG7 Classic.

Radii: 28px cards, 20px option rows, 44px phone corners. Shadows: the same as the hero.

2. Section structure (desktop 1440, ~1000px tall, cloud-white background)
<section id="explained" aria-labelledby="explained-title">
  <Ticker />                       full-bleed strip overlapping the hero's bottom edge
  <div class="grid">              12-col grid, 120px gutters
    Row A: text (cols 1–5)  |  QuestionPhone (cols 6–12, top)
    Row B: PointsPhone (cols 1–6, bottom, cropped by the section edge) | text (cols 7–12)
  </div>
  <Clouds variant="light" />       4 cyan clouds at 35% (behind the sticker, right edge, left-middle, right-middle)
</section>

The two rows overlap diagonally, as in the reference: Row A's phone sits upper-right and Row B's phone lower-left. Row B's phone is cut off by the section's bottom edge (overflow: hidden on the section, phone translated down about 12%).

3. Components
3.1 Ticker
Full-bleed chartreuse strip, 88px tall, rotated −1.5°, overlapping the hero by about 40px (negative margin-top, z above both sections). A navy 1px line at 10% opacity runs along the top and bottom edges.
Content: navy JetBrains Mono 600, 30px caps, letter-spacing 0.02em: SFRA ✱ ISML ✱ CARTRIDGES ✱ BUSINESS MANAGER ✱ SCAPI ✱ PAGE DESIGNER ✱ AGENTFORCE ✱ RELEASE-CHECKED ✱. Duplicate the content for a seamless loop. The ✱ separators are 26px.
Accessibility: the ticker is aria-hidden="true", with an sr-only list of the same terms after it.
3.2 Row A text
Eyebrow: mono 28px, navy, "QUESTION 1 · FREE".
<h2 id="explained-title">: display clamp(56px, 6.2vw, 96px), navy, two lines: "Every option" / "explained." A chartreuse hand-drawn underline scribble (SVG, a slightly wavy marker stroke, 10px, round caps, overshooting both ends) sits under "explained.".
Body: General Sans 500, 26px, slate, max 34ch: "Pick an answer. See why each option is right or wrong, with the official source."
3.3 QuestionPhone (interactive mini-quiz, landscape orientation as in the reference)
Device shell (CSS only):
rounded rectangle, 44px radius, 14px navy bezel #032D60, with a 2px sky-blue outer rim and a subtle inner highlight (inset 0 2px 0 rgba(255,255,255,.25));
screen: white, 30px radius;
status bar: "9:41" at the left, signal / wifi / battery icons (inline SVG) at the right.
3D placement: container perspective: 1600px. Phone at rest: rotateY(-14deg) rotateX(8deg) rotateZ(-3deg), about 860px wide, deep soft shadow offset to the bottom-left.
Sticker: the cloud-shaped sticker "reason for / every option" (two lines, navy mono, white fill) overlaps the phone's top-left corner, rotated −14°.
Screen content (state-driven):
Question: General Sans 700, 30px, navy: "Where do you set the cartridge path for a site?"
Four option rows (each a <button role="radio"> inside a role="radiogroup"), 20px radius, 1px cyan border, white fill. Each has a 24px radio circle, the option label (General Sans 700, 24px) and a reason line (mono 17px, slate) that is hidden until the question is answered:
"dw.json" — "Holds upload settings, not the site path."
"Business Manager site settings" — "Administration › Sites › Manage Sites." (correct)
"package.json" — "Build config only."
"An ISML template" — "Templates render pages."
Footer: a 1px cyan rule, then mono 18px navy "Source: official docs · checked 12 Dec 2026". "official docs" is a link (placeholder href #, target="_blank", rel="noopener").
States:
idle: no reasons shown; a faint hint chip at the bottom-right, "Tap an answer", in cyan.
answered-correct: the correct row fills chartreuse, its radio fills navy, the check draws, and "Correct ✓" appears at the right. Reasons reveal on all rows (stagger).
answered-wrong: the chosen row gets a 2px tangerine border, a tangerine dot and the label "Not quite"; the correct row still fills chartreuse with "Correct ✓"; all reasons reveal.
After answering, a small link "Try again ↺" replaces the hint chip and resets to idle.
Rule: an explanation is never shown before the user (or the auto-demo) answers.
3.4 Row B text
Eyebrow: mono 28px, navy, "THE 10-QUESTION CHECK".
<h2>: display, same size as Row A: "Ranked by" / "points lost."
Body: General Sans 500, 26px, slate: "Big sections cost more. We rank them by exam points, not percent."
New interactive control (not in the reference, add it under the body): a segmented toggle role="radiogroup" labelled "Rank by", with two options, "Percent" and "Points" (default Points). It is a pill track in cyan with a sliding navy thumb; the active label is white on the thumb and the inactive label is navy. Next to it, a mono 16px slate caption: "Try it →".
3.5 PointsPhone (portrait, dark screen, interactive ranking)
Device shell: the same CSS shell as 3.3, portrait, about 520px wide. Screen navy #032D60. At rest: rotateY(12deg) rotateX(6deg) rotateZ(4deg), cropped by the section bottom.
Screen content:
status bar "9:41" plus icons, in white;
title: General Sans 700, 38px, white: "You got 6 of 10";
a list of four rows separated by 1px paleBlue lines at 30% opacity. Each row has an optional tangerine dot (top row only), an LCD numeral in chartreuse (DSEG7, 48px, with a ghost-segment layer at 10%) and the section name in General Sans 700, 24px, white;
a full-width chartreuse pill: "Start with App dev" (the label follows the top row, see the data below).
Data and ordering (the numbers must match this table):
Section	Exam questions	Correct in check	Share missed	Points at risk (rounded)
Application development	32	70%	30%	−10
Setup	7	40%	60%	−4
Data management	14	80%	20%	−3
Working with a site	7	85%	15%	−1
Points mode (default): rows ordered by points at risk: App dev −10, Setup −4, Data mgmt −3, Site −1. The tangerine dot sits on App dev. Button: "Start with App dev".
Percent mode: rows ordered by share missed: Setup 60%, App dev 30%, Data mgmt 20%, Site 15%. The numerals show "60%" "30%" "20%" "15%". The tangerine dot moves to Setup. Button: "Start with Setup". Under the list, a small paleBlue mono note appears: "Percent says Setup. Points say App dev. Points win."
Note: the reference image shows "−5" for Setup. Use −4 (7 × 60% = 4.2), so the numbers are consistent across the whole site.
Row hover / focus tooltip: shows the formula in a small white card with navy mono text, for example "32 questions × 30% missed ≈ 10 points" (computed from the data).
4. Motion

All triggers use ScrollTrigger inside one useGSAP context for the section. Pause the loops when the section is off-screen.

4.1 Ticker
An infinite horizontal loop (horizontalLoop helper or a gsap.to xPercent loop), base speed 60px/s.
Scroll velocity reactive: use Observer or ScrollTrigger.getVelocity() to speed up to 4× while scrolling fast (with a quickTo ease back to base over 0.8s) and skew the strip ±4° with velocity (clamped). Scrolling up reverses the direction.
Hover: the speed eases down to 0.25×. The ✱ separators rotate continuously (one full turn every 6s, each separator offset in phase).
Entrance: the strip slides in from x −8% with an opacity fade when the hero is 85% scrolled.
4.2 Row A entrance (trigger: Row A top at 75% of the viewport)
t	Element	Animation
0.00	Eyebrow	TextPlugin scramble-in, or chars stagger y 12→0, 0.5s
0.10	h2	SplitText lines + chars, masked; yPercent 110→0, stagger 0.02, 0.9s, out
0.80	Underline scribble	DrawSVG 0→100%, 0.7s, power2.inOut
0.60	Body	words y 16→0, opacity, stagger 0.015
0.20	Phone	from rotateY(-35deg) rotateX(24deg) rotateZ(-10deg) translateY(80px), opacity 0 → rest pose, 1.2s, out
1.10	Sticker	slap-on: from y −60, rotate −40, scale 1.3 → rest; spring
1.20	Option rows	y 14→0, opacity, stagger 0.07
Scroll scrub while Row A passes (scrub 0.8): the phone tilt flattens from its rest pose toward rotateY(-6deg) rotateX(3deg), and the phone moves y −40px relative to the text (parallax).
4.3 Auto-demo (once, when the QuestionPhone is fully in view, if the user hasn't interacted)
Wait 0.8s. A ghost tap ripple (a cyan circle that scales and fades) appears on option 1, "dw.json".
Option 1 goes to the answered-wrong styling (tangerine border, "Not quite"), the correct row fills chartreuse, and the reasons reveal (stagger 0.08, height auto via Flip or a grid-rows trick, opacity 0→1, y 6→0).
Hold 2.5s, then reset to idle (reasons collapse), tap the ripple on option 2 → answered-correct. The check draws (DrawSVG 0.3s), "Correct ✓" pops (pop), and a burst of 6 tiny chartreuse "spark" lines radiates from the check (0.5s).
Stop. The hint chip changes to "Your turn: tap any answer."
Any user interaction cancels the auto-demo immediately (timeline.kill()) and hands over control.
4.4 Row A micro-interactions
Option rows:
hover: the border goes navy, the row lifts y −2px, and the radio ring scales to 1.1;
press: scale 0.98;
keyboard: arrows move focus, Enter/Space answer;
answer: the selected radio fills with a navy dot (scale 0→1, pop) and the result states animate as in the auto-demo;
wrong answer: the chosen row shakes x ±5px, 3 cycles, 0.35s.
"Try again ↺": the icon spins 360° on hover, and clicking it reverses the reveal animation.
Source link: an underline slides in on hover, with a small ↗ that nudges up-right 2px.
Sticker: on hover it peels (rotate −14 → −6, scale 1.06, bigger shadow); on click it wobbles.
Pointer parallax (fine pointer only): the phone tilts ±4° toward the cursor using quickTo, the shadow shifts opposite, and the clouds move ±10px.
4.5 Row B entrance (trigger: Row B top at 75%)
t	Element	Animation
0.00	Phone	from rotateY(35deg) rotateX(20deg) rotateZ(12deg) translateY(120px), opacity 0 → rest, 1.2s, out
0.30	Eyebrow / h2 / body	same pattern as Row A
0.50	Title "You got 6 of 10"	"6" counts up from 0 (0.6s)
0.60	Rows	stagger 0.1: the line draws left→right (scaleX), then the LCD numeral counts from 0 down to its value with 2 segment flickers, then the name slides in x −10→0
1.30	Tangerine dot	scale 0→1, pop, then pulses (ring scale 1→2.2, fading out, 1.6s loop)
1.40	Button	scale 0.9→1, pop
1.50	Toggle	fades in, and the thumb nudges once toward "Percent" and back, to hint that it's interactive
Scroll scrub: the phone's rest tilt flattens slightly, and the phone moves y +30px (opposite to Row A's phone, giving cross-parallax).
4.6 Row B micro-interactions (the key demo)
Toggle change:
The thumb slides (0.4s, spring-light: elastic.out(1,0.6)).
The rows re-order with GSAP Flip (0.7s, power3.inOut, stagger 0.04): capture the state, re-sort the DOM, then Flip.from.
During the move, every LCD numeral scrambles through segments for 0.25s, then lands on its new value (points ↔ percent).
The tangerine dot jumps to the new top row along a small arc (MotionPath or a y/x tween with an arc ease).
The button label rolls vertically to the new text.
The Percent-mode note fades in or out.
A polite live region announces "Ranked by percent: Setup first" or "Ranked by points: Application development first".
Row hover / focus: the row background goes paleBlue at 8%, and the formula tooltip appears (scale 0.95→1, opacity, 0.2s), anchored to the numeral.
Button: magnetic (max 10px) on desktop, an arrow appears on hover, and a navy 6% sweep runs across it. Its link goes to /exams/b2c-commerce-developer#check (placeholder).
Pointer parallax: the same treatment as Row A, on the opposite tilt axis.
4.7 Reduced motion
The ticker is static: show one full line, centred, with no loop.
No entrances or scrub: everything renders in its final state.
No auto-demo: the QuestionPhone starts idle with the hint "Tap an answer".
Answering and the toggle still work, using instant state changes and opacity fades only (no Flip movement, no scramble).
5. Responsive
≥1280: as designed.
1024–1279: phones scale to 0.85; the text columns stay at 5 cols.
768–1023: single column per row (text, then phone); both phones at 82vw, tilt reduced by half; the ticker is 64px tall with 22px text.
<768:
the QuestionPhone switches to portrait (option rows stack with reasons under them);
phone tilt is reduced to rotateZ(±2deg) only;
the PointsPhone is not cropped;
the toggle is full width;
the auto-demo still runs once;
no pointer parallax and no magnetic effects;
all tap targets ≥ 44px.
6. Accessibility
One <h2> per row. The phone screens are real semantic UI:
Question: fieldset / legend (the question text), radios, and aria-live="polite" for the result ("Correct. Business Manager site settings." / "Not quite. The answer is Business Manager site settings.").
Ranking: an ordered list <ol> that is re-ordered in the DOM, not just visually, so screen readers follow the new order.
Decorative shells, clouds, stickers, scribbles and the ticker are aria-hidden.
Visible focus: a 3px chartreuse ring plus a 2px navy offset ring. On the navy screen, use a white offset ring.
Contrast: token pairs only (all pass WCAG AA).
7. Performance
No images in this section. Phones are DOM, clouds are inline SVG.
Lazy-initialise the GSAP timelines when the section is within 1 viewport of entering.
Use will-change only while tweening. Pause the ticker and the pulse loops when off-screen or the tab is hidden.
CLS 0: reserve phone sizes with aspect-ratio.
8. Acceptance checklist
[ ] At 1440 it matches the reference composition, with Setup at −4.
[ ] The ticker loops seamlessly, reacts to scroll speed and direction, and slows on hover.
[ ] The auto-demo plays once, is cancelled by any interaction, and never shows reasons before an answer.
[ ] All four answers produce the correct states. "Try again" resets.
[ ] The Percent/Points toggle re-orders with Flip, scrambles the LCDs, moves the dot, updates the button and announces the change.
[ ] Keyboard-only and screen-reader passes work; reduced motion works; 375 / 820 / 1440 / 1920 layouts are correct.
[ ] 60fps on a mid-range laptop; no layout shift.
9. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 2":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.

B. Optional upgrade assets (list them only if you think they would visibly improve realism), each with: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Likely candidates:

phone-shell-landscape / phone-shell-portrait: a photoreal matte navy (#032D60) thin-bezel smartphone frame, front-on, with the screen area filled flat pure #00FF00, so the real DOM screen can be placed over it after the green is removed. 2400px on the long side. Flat mid-grey #808080 background, no shadow (the shadow is drawn in CSS).
Each prompt must say to attach the hero reference image for colour and lighting consistency. It must specify a "photoreal product render, KeyShot quality, soft key light top-left", and end with the negatives: no text, no logos, no icons on the screen, no reflections of a scene, no extra objects, no drop shadow.

C. Post-processing: remove the grey background and the green screen area (for example with rembg plus a chroma-key, or any background remover), trim with 2% padding, export WebP/AVIF, and save to public/assets/section2/. State the CSS insets the DOM screen needs, and add ?debug=phones to align them, with a "Copy config" button like the hero's switch debug mode.
