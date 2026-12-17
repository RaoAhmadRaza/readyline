# Build brief: Readyline section 5, "Four rules. All public." (for a coding agent)

Build the rules section that follows section 4, to the same award-level standard. Match the attached reference image (Ready_Verdict__Four_Public_Rules.png). Where this brief and the image disagree, this brief wins.

This section reuses the hero's ReadySwitch (the layered image switch: base + lever + CSS lamps + DOM LCD, configured by switch.config.ts). Everything else is built in code. When you are done, output an Asset Request (format at the end).

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Draggable, InertiaPlugin, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Sticker, Clouds, Grain and Lcd components.
ReadySwitch from the hero, unchanged. Add these props if they don't exist yet:
position: number (0–1, the lever amount toward READY)
lamp: "notYet" | "ready"
lcd: string
interactive: boolean
onAttempt(): void
allowReady: boolean (when false, dragging to READY is refused and springs back, exactly as in the hero)
Tokens: sky #0B5FD9 (background) · navy #032D60 · cyan #8ED0FF (large text only on sky) · chartreuse #D6FF3D · tangerine #FF6A3D · white · paleBlue #E3EFFF.
2. Fixes to the reference image
The Setup tag must read "Setup 57%", not 58%. (Two mocks = 14 Setup questions; 8 of 14 = 57%; 60% needs 9 of 14. This matches section 4.)
The sticker uses proper quote marks: We never say ‘you will pass’.
3. Layout (desktop 1440, ~960px tall)
Background: sky #0B5FD9, with 5 flat clouds in #2A74E0 (solid, no blur): top-left, top-right, behind the caption, right-middle, and bottom-centre. Film grain at 4%.
Left column (cols 1–6):
eyebrow: JetBrains Mono 36px, cyan, "THE READY VERDICT";
<h2>: display clamp(64px, 7vw, 120px), white, line-height 0.9: "Four rules." / "All public.";
the rules list (<ol>): four rows, each 84px tall, separated by 2px cyan lines at 70% opacity. Each row has:
the number in chartreuse JetBrains Mono 700, 44px ("01"–"04");
the rule in General Sans 700, 30px, white;
a status badge at the right: a 64px chartreuse circle with a navy check (met), or a tangerine pill with navy General Sans 700 text (not met).
"Two mocks in a row at 45/60 or more" — met
"Both made of unseen questions" — met
"No section under 60% across both" — not met: "Setup 57%"
"Latest mock under 14 days old" — met
the sticker: white pill, navy JetBrains Mono 700 34px, rotated −4°: "We never say ‘you will pass’."
Right column (cols 7–12):
caption: JetBrains Mono 48px, cyan, centred above the switch: "3 of 4 rules met";
ReadySwitch: about 700px wide, the same 3/4 view and lighting as the hero, position = 0.75, lamp notYet (tangerine lit, READY dark), LCD "47/60", with a soft CSS contact shadow.
4. The rules model (data/rules.ts)
ts
export const rules = [
  { id: 1, text: "Two mocks in a row at 45/60 or more", met: true,
    why: "One good mock can be luck. Two in a row is a pattern. 45 is the pass mark plus a 10-point margin.",
    detail: "Mock 1: 46 · Mock 2: 47" },
  { id: 2, text: "Both made of unseen questions", met: true,
    why: "Seen questions inflate scores. Mocks come from a separate pool you never practise on.",
    detail: "0 repeated questions" },
  { id: 3, text: "No section under 60% across both", met: false, tag: "Setup 57%",
    why: "One weak section can sink a pass. We count both mocks together because 7 Setup questions is too few to judge alone.",
    detail: "Setup: 8 of 14 · needs 9" },
  { id: 4, text: "Latest mock under 14 days old", met: true,
    why: "Knowledge fades. A recent result describes you now.",
    detail: "Last mock: 4 days ago" },
];

Lever position = met count ÷ 4. The lamp is ready only when all four are met.

5. Components
RulesSection.tsx — the shell, pin/scrub orchestration and playground state.
RuleRow.tsx — the row, the badge (check ↔ tag morph), the expandable "why" panel and the playground toggle.
RulesCounter.tsx — the "N of 4 rules met" caption with a rolling digit.
ReadySwitch — reused.
Sticker, Clouds, Grain — reused.
6. Motion
6.1 Scroll story (desktop ≥1024 with a fine pointer: pinned and scrubbed)
Pin the section when its top reaches the viewport top. The scroll length is 5 beats × 45vh. Each beat snaps (snap to the labels, duration 0.3–0.6s).
Beat 0, the intro:
the eyebrow types in;
the h2 reveals (SplitText lines + chars, masked, yPercent 110→0, stagger 0.018);
the switch rises (y 80→0, rotateX 12→0);
the lever sits at 0;
the caption reads "0 of 4 rules met";
all four rows show a muted state: the text at 45% opacity and an empty dashed circle as the badge.
Beat 1, rule 01:
the row text brightens to 100%;
a cyan scan line sweeps across the row (left→right, 0.4s);
the dashed circle fills chartreuse (scale 0.6→1, pop) and the check draws (DrawSVG);
the caption digit rolls to 1;
the lever moves to 0.25 (spring);
the LCD flickers once.
Beat 2, rule 02: the same pattern. The lever moves to 0.5 and the caption to 2.
Beat 3, rule 03 (the fail):
the row brightens;
the scan line sweeps but stops at 60% of the row and turns tangerine;
the badge morphs from the circle into the tangerine pill "Setup 57%" (Flip from the circle bounds, 0.45s);
the row shakes x ±6, 3 cycles;
the lever tries to move to 0.75, gets refused and springs back to 0.5 (the "attempt" animation);
the NOT YET lamp double-blinks;
the caption stays at 2.
Beat 4, rule 04:
the badge fills chartreuse and the check draws;
the caption rolls to 3 (it now reads "3 of 4 rules met");
the lever moves to 0.75 and settles with a small overshoot;
the lamp stays tangerine;
the sticker slaps on (from y −60, rotate −30, scale 1.3 → rest; spring).
Unpin: everything stays in its final state.
Scrolling back up reverses the beats cleanly. Every step is a labelled tween in one master timeline, driven by ScrollTrigger scrub 0.6.
6.2 Without pin (<1024, touch, or when the flag is off)
Entrance on enter (top at 70%): the eyebrow, then the h2, then the rows stagger in already in their final states (0.12s apart).
Rule 3 shakes once, and the switch's lever animates 0 → 0.75 with an attempt-bounce at 0.5.
6.3 Micro-interactions (after the story has played)
Rule rows (hover/focus):
the row background goes white at 6%;
the number scales to 1.08;
a "+" chevron appears at the far right.
Rule rows (click / Enter): the row expands (height via the grid-rows 0fr→1fr trick, 0.35s, power3) to show:
the why text (General Sans 500, 22px, paleBlue);
the detail in a chartreuse-outlined mono chip.
Only one row is open at a time (opening a row closes the others with Flip).
Rule 3 tag: hover/focus shows a tooltip, "8 of 14 Setup correct · needs 9". Clicking it smooth-scrolls up to section 4's Verdict step with the "What if?" bar focused (an optional cross-link; use the #see-it-work anchor plus the step index).
Playground mode ("Try the rules"): a small white outlined pill button under the list: "Try the rules ↺". Clicking it switches the badges to toggles (role="switch"). The user can flip any rule met/unmet:
the lever moves to met ÷ 4 (spring), and the caption digit rolls;
at 4 of 4:
the lever snaps fully to READY (back.out);
the tangerine lamp fades and the chartreuse READY lamp lights;
the LCD flickers to "50/60";
the caption reads "4 of 4 rules met" and gets a chartreuse underline scribble (DrawSVG);
10 chartreuse sparks burst from the READY lamp;
the sticker swaps to "Ready means book it." (flip);
dropping below 4 reverses all of this;
a "Back to the example" link restores the original state (1, 2 and 4 met; 3 not).
The aria-live="polite" region announces "3 of 4 rules met. Not yet." / "4 of 4 rules met. Ready."
Switch:
hover tilts ±6° toward the cursor (quickTo), the lamp glow strengthens, and the contact shadow shifts;
dragging the lever: when not all rules are met, it is refused and springs back, with a speech bubble above the switch: "Not yet. Rule 3: Setup is under 60%." (it names the failing rules from state);
in playground mode with 4 of 4 met, dragging is allowed and lands on READY;
keyboard: Enter/Space plays the attempt.
Sticker: on hover it peels (rotate −4 → 2, scale 1.05); on click it wobbles.
Idle loops (in view only):
the clouds drift x ±30px over 50–70s;
the NOT YET lamp breathes (2.4s);
the switch floats ±3px;
the LCD does one random single-digit flicker every ~10s.
Pointer parallax (fine pointer): clouds ±12px, switch ±8px, text ±2px.
6.4 Reduced motion

No pin, no scrub, no scan lines, shakes, sparks or floats: render the final state. Row expanding, tooltips and playground toggles still work, with instant changes and opacity fades. The lever moves instantly.

7. Responsive
1024–1279: the switch scales to 0.85; rule text 26px; the pin stays.
768–1023: no pin. The switch and caption move above the list (centred, 70vw). The list is full width.
<768:
h2 clamp(52px, 13vw, 72px);
the switch at 86vw sits under the h2 and above the list;
the caption is 28px;
rows wrap their text (min 64px tall), with the badge at the right;
the rule 3 tag goes under its text if needed;
the playground button is full width;
tap targets ≥ 44px; no parallax.
8. Accessibility
<h2> for the title. The rules are an <ol>, and each row exposes its status in text ("met" / "not met: Setup 57 percent").
Expandable rows are <button aria-expanded> controlling a region.
Playground toggles are role="switch" with aria-checked.
The switch is a <button> with a live result message.
The caption is aria-live="polite" only in playground mode, so the pinned scroll story doesn't flood screen readers.
Cyan text on sky is used for large text only (eyebrow ≥ 36px, caption ≥ 28px). Everything else uses white or paleBlue.
Focus rings: 3px chartreuse with a 2px navy offset.
9. Performance
The switch images are shared with the hero (same files, cached). loading="lazy" here, since the hero preloads them.
One master timeline. will-change only during tweens. Pause the loops off-screen. CLS 0: reserve the switch's aspect ratio and the expanded-row height animates inside a fixed list container.
10. Acceptance checklist
[ ] Matches the reference at 1440, with "Setup 57%" and correct quote marks.
[ ] The pinned story plays beats 0–4 (with rule 3's refused lever attempt) and reverses cleanly.
[ ] Rows expand to show why and detail; the rule 3 tooltip and the cross-link work.
[ ] Playground: toggles drive the lever, lamps, LCD, caption and sticker; 4 of 4 → READY; reset works.
[ ] Lever drag is refused unless 4 of 4 are met in the playground, and the bubble names the failing rule.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 5":

A. Required assets: this section should need no new assets. It reuses the hero's switch-base and switch-lever (or the Plan B frames switch-frame-0 … switch-frame-4; position 0.75 = frame 3). Confirm which plan the hero uses and that these files cover every lever position this section needs (0, 0.25, 0.5, 0.75, 1).
B. Anything missing: if the hero assets don't cover something (for example, Plan B frames don't allow the smooth 0.25-step tweens), list exactly which extra files are needed. For each: file name · use · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must:
say to attach the hero reference image and switch-base, and to match the object exactly (body, seams, screws, knurled lever, engraved "NOT YET"/"READY", camera angle, lighting);
state the exact lever position, with lamps OFF and the LCD blank;
require a flat, even mid-grey #808080 background with no shadow, floor or reflections, for background removal;
end with the negatives: no text besides the engraved labels, no logos, no extra objects, no glow, no drop shadow.
C. Post-processing: remove the background, trim with 2% padding, export WebP/AVIF, save to public/assets/hero/, and align with ?debug=switch.
