# Build brief: Readyline section 11, "Book when it says so." (final CTA + footer, for a coding agent)

Build the closing section and the site footer, to the same award-level standard. Match the attached reference image (Book_When_It_Says_So.png). Where this brief and the image disagree, this brief wins.

This section reuses the hero's ReadySwitch and pays off the story the page has told. The switch sat on NOT YET in the hero and stopped at three-quarters in section 5. Here it finally flips to READY. Everything else is built in code. When you are done, output an Asset Request (format at the end).

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Draggable, InertiaPlugin, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Sticker, Clouds, Grain, Lcd, ReadySwitch, cartStore and FlyToCart components.
The selected exam from the hero's ExamPicker must live in a shared store (examStore), so this section's buttons follow the visitor's choice. Default: B2C.
Tokens: navy #032D60 (background) · navy-lift #0A3B78 (clouds and the "lights on" tint) · chartreuse #A6E9C5 · tangerine #FF6A3D · white · paleBlue #E3EFFF · cyan #8ED0FF (large mono text and links on navy).
2. Layout (desktop 1440, ~940px including the footer)
Background: navy, with 5 flat clouds in #1A4A86 at 70% (top-left, left-lower, right-upper, right-lower, and one behind the headline at 30%). Film grain at 4%.
Headline (<h2>): centred, display clamp(64px, 7.6vw, 124px), white: "Book when it says so." with a chartreuse hand-drawn double-stroke underline scribble under "says so." (two slightly offset marker strokes, as in the reference).
Switch: centred, about 720px wide, 3/4 view, the same lighting and contact shadow as the hero. Final state:
position = 1 (lever fully on READY);
lamp ready (chartreuse READY lamp lit, NOT YET lamp dark);
LCD "50/60".
Sticker: chartreuse with navy JetBrains Mono 700, 34px, rotated 8°, overlapping the switch's top-right: "4 of 4 rules".
CTA row, centred, 28px gap, both pills 96px tall:
Primary: a chartreuse pill with navy display 42px text: "Try question 1 →" (links to /exams/{selectedExam}#q1).
Secondary: a 3px white outlined pill with white display 42px text: "Get the full exam · $24". The price comes from data/products.ts for the selected exam.
Trust line: JetBrains Mono 30px, cyan, centred: "No account · One payment · 14-day refund".
Footer, divided by a 1px paleBlue line at 25%:
left: the wordmark "Readyline" (display 40px white);
centre: links in General Sans 600, 24px cyan: "Method" "Corrections" "Updates" "Refunds" "Contact";
right: JetBrains Mono 20px paleBlue: "Independent. Not affiliated with Salesforce."
New, a second footer line (small, JetBrains Mono 16px paleBlue at 70%): "© 2026 Readyline" at the left and a "Back to top ↑" text button at the right.
3. Components

FinalCtaSection.tsx · FinalSwitchStage.tsx (wraps ReadySwitch with the scroll story) · CtaRow.tsx · Footer.tsx · BackToTop.tsx · reused Sticker, Clouds, Grain, ReadySwitch, Lcd, FlyToCart.

4. Motion
4.1 The payoff (scroll-scrubbed; desktop and tablet)

Trigger: from the section top at 85% of the viewport to the switch centre at 50%, scrub 0.7. One master timeline:

Progress	What happens
0.00	The switch starts where section 5 left it: position 0.75, NOT YET lamp lit (tangerine), LCD "47/60". The headline is hidden, and the CTAs are hidden
0.10–0.35	Headline: SplitText words + chars, masked, yPercent 110→0 (scrubbed)
0.35–0.55	The LCD counts 47 → 50 (snap 1) with segment flickers on each change
0.55–0.75	The lever travels 0.75 → 1.0 (scrubbed)
0.75	The click moment (this fires once as a non-scrubbed tween when progress crosses 0.75, and reverses if the user scrolls back): the lever overshoots and settles (back.out(3), 0.35s); the tangerine lamp switches off (two flickers → 0); the chartreuse lamp lights up (flicker on → steady); 12 chartreuse sparks burst from the READY lamp; the switch body gives a 2px "thunk" (y +2 → 0); the background does a subtle "lights on", a flat colour tween navy → navy-lift (#0A3B78) over 0.6s; the sticker "4 of 4 rules" slaps on (spring)
0.80–0.95	The scribble under "says so." draws (both strokes, DrawSVG, 0.15 apart)
0.85–1.00	The CTAs rise in (y 30→0, opacity, stagger 0.08), then the trust line fades in
Scrolling back up reverses everything (the click moment reverses as a tween: READY lamp off, NOT YET lamp back on, lever back to 0.75).
Once the user scrolls past the section, the final state locks.
4.2 The switch as a toy (after the payoff)
Hover: tilts ±6° toward the cursor (quickTo), the contact shadow shifts, and the READY lamp glow strengthens.
Drag the lever toward NOT YET: Draggable rotation with inertia.
If released past 50% toward NOT YET: it springs back to READY (spring), the READY lamp blinks twice, and a speech bubble appears above the switch for 2.5s: "Nope. You earned this one."
Keyboard: Enter/Space plays the same flick.
This mirrors the hero, where the switch refused READY: here it refuses to go back.
Click the READY lamp: another small spark burst (rate-limited to once per second).
4.3 CTA micro-interactions
"Try question 1 →": magnetic (max 12px); the arrow slides +8 and loops once; a navy 6% sweep; press scales to 0.97. On hover, a tiny tooltip above it shows the selected exam: "B2C Commerce Developer · question 1".
"Get the full exam · $24":
hover: the outline fills white from the left (clip-path wipe, 0.35s), and the text turns navy;
magnetic;
click: adds the selected exam to the cart using the existing FlyToCart animation (from the button to the nav cart button), then opens the CartDrawer;
if the item is already in the cart: the label morphs to "In cart ✓ · View cart" and a click opens the drawer;
the label is always computed from examStore + products.
Trust line: the "·" separators pulse once when the CTAs land.
4.4 Footer micro-interactions
Wordmark: on hover, the letters do a quick wave (SplitText chars y −6 → 0, stagger 0.03, sine).
Links: a chartreuse 2px underline slides in from the left and exits to the right.
"Back to top ↑": Lenis scrollTo(0) over 1.6s (expo.inOut). When it arrives at the top, the hero switch plays its intro lever wiggle once (dispatch a custom event readyline:back-to-top that the hero listens for). The arrow does a small upward hop on hover.
4.5 Idle loops (in view only, after the payoff)

The READY lamp breathes (opacity 0.8 ↔ 1, 2.4s); the clouds drift x ±30px over 50–70s; the switch floats ±3px; every ~10s the LCD does a single-digit flicker.

4.6 Reduced motion

No scrub and no click moment: render the final READY state directly (lever 1.0, READY lamp lit, LCD "50/60", sticker, CTAs, scribble visible, background at navy-lift). The lever toy works with instant snap-back and the bubble. The CTAs and the cart still work (no fly animation; show the drawer directly).

5. Responsive
1024–1279: the switch at 600px; the headline clamps down; the CTAs stay side by side.
768–1023: the switch at 72vw; the CTAs stay side by side at 80px tall; the footer links wrap onto 2 lines.
<768:
the headline wraps to 2 lines ("Book when it" / "says so.");
the switch at 88vw;
the sticker moves to the switch's top edge;
the CTAs stack full width (primary first);
the trust line is 18px;
the footer stacks: wordmark, links (2 columns), the affiliation line, then © plus Back to top;
the scroll payoff still runs (scrub), with lighter sparks (6);
no tilt; the lever drag works by touch;
tap targets ≥ 44px.
6. Accessibility
<h2> for the headline and <footer> with <nav aria-label="Footer">.
The switch is a <button> labelled "Readiness switch: ready", with a live message on the flick ("Still ready.").
The sticker and the scribble are decorative. The CTA accessible names include the exam ("Get the full B2C Commerce Developer exam, 24 dollars").
Focus rings: 3px chartreuse with a 2px white offset on navy. Cyan text on navy passes AA.
The background "lights on" tween stays within AA for every text pair.
7. Performance
The switch images are shared with the hero (cached; lazy here). One master timeline. Use will-change only during the payoff. Pause the loops off-screen. CLS 0: reserve the switch's aspect ratio and the CTA row height from the start.
8. Acceptance checklist
[ ] Matches the reference at 1440 (READY state, sticker, CTAs, trust line, footer), plus the © / Back-to-top line.
[ ] The scroll payoff runs 0.75 → READY with the LCD at 47→50, the click moment, the sparks, "lights on" and the sticker, and reverses cleanly.
[ ] Lever toy: dragging toward NOT YET springs back with "Nope. You earned this one."
[ ] The CTAs follow the selected exam; "Get the full exam" adds to the cart with fly-to-cart and opens the drawer; the in-cart state works.
[ ] Back to top scrolls smoothly and triggers the hero wiggle.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
9. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 11":

A. Required assets: this section should need no new assets. It reuses the hero's switch-base and switch-lever (or the Plan B frames, where READY = switch-frame-4). Confirm that the hero assets render correctly at position = 1 with the READY lamp overlay, on the navy background (check for edge fringing from the background removal against navy). If fringing shows, say exactly which file needs re-cutting.
B. Anything missing: if any switch state can't be produced from the existing files, list the extra files. For each: file name · use · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must:
say to attach the hero reference image and switch-base, and to match the object exactly (body, seams, screws, knurled lever, engraved "NOT YET"/"READY", camera angle, lighting);
state the lever position, with lamps OFF and the LCD blank;
require a flat, even mid-grey #808080 background with no shadow, floor or reflections;
end with the negatives: no text besides the engraved labels, no logos, no extra objects, no glow, no drop shadow.
C. Whole-site wrap-up: since this is the last section, also list every asset used across all 11 sections (file name, which sections use it, status: delivered / placeholder) and every placeholder value still in the data files (prices, support email, reply time, refund rule, changelog entries, vote options), so the user has one final checklist before launch.

## Where the build differs from this brief

- **"Locks once scrolled past" became "locks once used".** This is the last section, so nothing lies past it. Scrolling back always rewinds the payoff, until the visitor presses or focuses a button or link in the section. After that it stays at READY.
- **Before the click, the switch is not a toy.** Touches and drags pass through it, so a thumb on it scrolls the page instead of skipping the payoff. The keyboard can still reach it, which finishes the payoff.
- **The switch is the hero's straight-on view**, not the reference's 3/4 view, because it is the same image. It is 675px wide at 1440 x 900 and 720px on taller windows, so the headline, the switch and the footer share one screen.
- **The footer sits after `</main>`** in `page.tsx`, so it is the page's footer landmark. It lights up with the section through CSS.
- **Back to top uses GSAP's ScrollTo**, as section 4 does, because the Lenis instance is private to `SmoothScroll.tsx`. Same time and ease. A wheel, touch or key press stops it, and keyboard focus moves to the wordmark.
- **The wordmark wave and the links are CSS only**, without SplitText.
- **The speech bubble is white**, because the hero's navy bubble would not show on navy. It briefly covers part of the headline.
- **Phones use smaller type than the brief:** headline 14.4vw, trust line 3.8vw (18px at most), so each stays on its line.
- **The buy button is named "Get the full exam · $24, B2C Commerce Developer".** The brief's wording puts the exam name inside the visible words, so voice control could not find the button by what it says.
- **`price` comes from section 9's `data/products.ts`**, and the cart from its `components/cart/`. Merge section 9 first.
