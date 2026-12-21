# Build brief: Readyline hero section (for a coding agent)

You are building ONE section, the hero of the Readyline landing page, to award-level quality: pixel-faithful to the attached reference image, with rich GSAP animation and micro-interactions. Build everything in code except the photoreal 3D hardware switch. For the switch, build a coded placeholder with the final layer structure. When the build is done, output an **Asset Request** (format at the end) with ready-to-paste image prompts for the assets you need.

Do not generate images yourself. Do not use stock images or external image URLs.

---

## 1. Product context (so the details make sense)

Readyline is a practice-exam portal for Salesforce certification candidates. Its promise is to tell a learner whether they are ready to book the exam, and if not, what to fix. "Ready" is decided by four public rules, so the hero's idea is: **"Ready isn't a feeling."** The hardware switch is the brand's signature object: it sits on **NOT YET** until the rules are met. Users can try to flip it, but it springs back.

## 2. Stack

- Latest Next.js (App Router) + TypeScript + Tailwind CSS.
- Latest GSAP 3 with `@gsap/react` (`useGSAP`), plus the ScrollTrigger, SplitText, DrawSVGPlugin, Draggable, InertiaPlugin, CustomEase and TextPlugin plugins (all free in GSAP 3).
- Lenis for smooth scroll, synced with ScrollTrigger.
- No three.js or WebGL. Depth comes from layered 2D, perspective transforms and parallax.
- If the repo already uses a different React setup, keep every behaviour in this brief and adapt the stack.

## 3. Reference

The user will attach the hero image (`Readyline_Exam_Prep_Hero.png`). Match it closely: composition, sizes, rotations, colours, type weights. Where this brief and the image disagree, this brief wins.

## 4. Design tokens (put these in Tailwind theme + CSS variables)

### Colours (use only these)
| Token | Hex | Use |
|---|---|---|
| `sky` | #0B5FD9 | Hero background |
| `navy` | #032D60 | Ink on light surfaces, dark cards |
| `cloud` | #F3F8FF | Light surfaces |
| `cyan` | #8ED0FF | Secondary cards, chips |
| `chartreuse` | #A6E9C5 | The only button colour, "ready", correct answers. Text on it is always navy |
| `tangerine` | #FF6A3D | "Not yet" lamp, flags. Never used as text on sky |
| `white` | #FFFFFF | Text on sky / navy |
| `paleBlue` | #E3EFFF | Secondary text on sky / navy |
| `slate` | #4A5B78 | Secondary text on light surfaces |
| `lcdBg` | #B9C4A6 | LCD screen background (grey-green) |
| `lcdInk` | #1F2A14 | LCD digits |

All text pairs above pass WCAG AA. No gradients anywhere, except the lamp glow and the soft shadows.

### Type (self-host, `font-display: swap`, preload the two display/body weights used above the fold)
- **Display:** Cabinet Grotesk Extrabold (Fontshare). Fallback: Clash Display Semibold. Tracking −0.04em, line-height 0.92.
- **Body / UI:** General Sans (Fontshare), weights 500 and 600. Fallback: Inter.
- **Mono:** JetBrains Mono 500 (Google Fonts).
- **LCD digits:** DSEG7 Classic (open source), with a faint "ghost" layer of `8`s at 8% opacity behind the real digits, like a real LCD.

### Shape and depth
- Card radius 28px. Tile radius 24px. Pill radius full. Button height 60px (CTA) / 48px (nav).
- Card shadow: `0 18px 40px -12px rgba(3,45,96,.45), 0 2px 0 rgba(255,255,255,.35) inset` (a light top edge plus a deep soft shadow).
- Film grain: an inline SVG `feTurbulence` noise layer over the whole hero at 4% opacity, `mix-blend-mode: overlay`, pointer-events none.

### Layers (z-index, back to front)
clouds-far → clouds-near → headline / picker / CTA → fan cards (sides) → switch → stickers → nav.

## 5. Layout (desktop 1440 × ~960, centred, 120px side gutters)

Positions are % of the hero height. Use flex/grid, not absolute positioning, for the content column. Only the fan and the clouds are absolutely positioned inside their own containers.

1. **Nav (4%)**: wordmark "Readyline" (display, 34px, white) at the left. At the right: "Exams" "Method" "Pricing" (General Sans 600, 19px, paleBlue, 40px apart) and the chartreuse pill "Start free" (navy text, 48px tall).
2. **Headline (8–31%)**: an `<h1>`, centred, `clamp(64px, 9.6vw, 150px)`, white, two lines: "Ready" / "isn't a feeling." The word "feeling." is wrapped by a hand-drawn chartreuse **cloud-outline scribble** (SVG, see §8) with a faint chartreuse outer blur (4px, 35% opacity) so it reads like marker ink.
3. **Label (33%)**: "What are you preparing for?", General Sans 700, 28px, white.
4. **Exam picker (37–48%)**: three tiles 380×150, 24px gap (see §6.2).
5. **CTA row (50–56%)**: the chartreuse pill "Try question 1 →", 64px tall, display font 30px. The cloud-shaped sticker "no sign-up" sits at its right, rotated −8°, overlapping the button's edge by 10px.
6. **Trust line (58%)**: JetBrains Mono 20px, paleBlue: "No account · One payment · 14-day refund".
7. **Product fan (61–84%)**: five pieces in an arc (see §6.4). The outer cards sit lower and are rotated more.
8. **Stats row (86–97%)**: four equal columns with 1px paleBlue dividers (60% opacity). Numbers in display font 96px white, labels in General Sans 600, 26px, paleBlue.

### Responsive
- **1024–1279:** headline clamps down; fan scales to 0.85; picker tiles 320 wide.
- **768–1023:** picker tiles 3-up at 240 wide with smaller text; the fan shows the question card, the switch and the timer card only; stats stay 4-up with smaller numbers.
- **<768:** headline `clamp(52px, 14vw, 72px)`. The picker becomes a horizontal scroll-snap row (tile width 78vw, a peek of the next tile visible). CTA full width with the sticker on its top-right corner. The fan shows the switch centred, with the question card and the timer card peeking behind it at ±12°. Stats become a 2×2 grid. Touch devices get no magnetic or pointer-parallax effects.

## 6. Components

Suggested files: `components/hero/Hero.tsx`, `Nav.tsx`, `Headline.tsx`, `CloudScribble.tsx`, `ExamPicker.tsx`, `CtaRow.tsx`, `Sticker.tsx`, `ProductFan.tsx`, `cards/QuestionCard.tsx`, `cards/CodeCard.tsx`, `cards/ReviewsCard.tsx`, `cards/TimerCard.tsx`, `ReadySwitch.tsx`, `switch.config.ts`, `Lcd.tsx`, `StatsRow.tsx`, `Clouds.tsx`, `Grain.tsx`, `lib/motion.ts` (shared eases and durations), `data/exams.ts`.

### 6.1 Data (`data/exams.ts`)
```ts
export const exams = [
  { slug: "b2c-commerce-developer", cloud: "COMMERCE CLOUD", name: "B2C Commerce Developer",
    meta: "60 q · 105 min · pass 65%", lcd: "47/60", timer: 6299 /* 01:44:59 */,
    reviewsDue: 6, card2: "code" },
  { slug: "agentforce-sales-consultant", cloud: "SALES CLOUD", name: "Agentforce Sales Consultant",
    meta: "60 q · 105 min · pass 73%", lcd: "51/60", timer: 6299,
    reviewsDue: 4, card2: "scenario" },
] as const;
```
Selecting an exam updates the fan's content: the LCD value, the reviews count, and card 2 (the code card for B2C, a scenario card for Agentforce).

### 6.2 ExamPicker
- `role="radiogroup"` with the label "What are you preparing for?". Each exam tile is `role="radio"` with `aria-checked`. Arrow keys move the selection; Enter or Space selects. Default selection: B2C.
- **Selected tile:** white fill, 4px chartreuse ring, a round chartreuse badge (44px) with a navy check in the top-right corner. Text navy: mono 20px eyebrow, display 40px name (2 lines), mono 20px meta.
- **Unselected tile:** sky fill, 2px white border, white text.
- **"More exams soon":** dashed 2px paleBlue border, mono paleBlue text, `aria-disabled="true"`, not focusable as a radio. On hover or tap, show a small tooltip "Next exams after launch". On click, shake x ±6px three times (0.4s).

### 6.3 CTA row
- `<a>` to `/exams/{selected.slug}#q1`. Its label stays "Try question 1 →".
- The sticker is a cloud-shaped SVG with a white fill, navy mono text "no sign-up" and a tiny shadow. It is decorative (`aria-hidden`).

### 6.4 ProductFan (decorative, `aria-hidden="true"` except the switch)
Resting transforms at 1440 (tune to match the reference):
| Card | Width | x offset from centre | y | rotate | Content |
|---|---|---|---|---|---|
| QuestionCard | 300 | −560 | +24 | −6° | white; four radio rows with placeholder bars; row 3 chartreuse with "Correct ✓" |
| CodeCard | 300 | −300 | +8 | −5° | navy; syntax-coloured mono (keywords chartreuse, strings cyan, rest white): `server.append('Show',` / `function (req, res, next) {` / `  var viewData =` / `    res.getViewData();` / `  next();` / `});` |
| ReadySwitch | 400 | 0 | 0 | 0 | see §7 |
| ReviewsCard | 300 | +300 | +8 | +5° | cyan; two checkbox rows; chartreuse chip "6 reviews due today" (count from data) |
| TimerCard | 290 | +560 | +24 | +7° | navy; chartreuse LCD panel with a live countdown "01:44:59" |

The scenario card (Agentforce variant of card 2) is navy with the mono label "SCENARIO" and three short white placeholder text bars.

### 6.5 StatsRow
A `<dl>`: "400" "original questions" · "4" "public ready rules" · "1·3·7" "day reviews" · "12" "months, one payment".

### 6.6 Clouds
6–8 flat cumulus shapes, drawn as inline SVG (union of circles plus a flat base). Two depth groups: far clouds are white at 8% opacity, near clouds at 12%. Positions follow the reference: top-left, top-right, mid-left, mid-right, and behind the fan.

## 7. ReadySwitch (the image-based "3D" object)

### Layer architecture (build it now with placeholders, then swap in the real images later)
```
<button class="switch" aria-label="Readiness switch: not yet. Try to flip it.">
  <div class="contact-shadow" />        CSS radial ellipse, navy 45%, blur 18px
  <img src="switch-base.webp" />         body; lever REMOVED (empty slot); both lamps OFF; LCD window BLANK
  <img src="switch-lever.webp" class="lever" />  lever only; rotates around its pivot
  <span class="lamp lamp--notyet" />     CSS glow overlay (tangerine)
  <span class="lamp lamp--ready" />      CSS glow overlay (chartreuse)
  <Lcd value="47/60" />                  DOM digits overlaid on the blank LCD window
</button>
```
- `switch.config.ts` stores every overlay as a percentage of the base image: `leverPivot {x,y}`, `leverAngle {notYet:-22, ready:22}` in degrees, `lamps.notYet {x,y,size}`, `lamps.ready {x,y,size}`, and `lcd {x,y,w,h,rotate,skewX,fontSize}`.
- **Lamp glow:** a radial gradient with `mix-blend-mode: screen`, plus a small hot white core. Off = opacity 0.
- **Placeholder:** until the assets exist, draw the switch in SVG/CSS with the same layers and anchor points: a rounded off-white box, a grey lever bar, two lamp dots and an LCD rectangle. Everything in this brief must already work on the placeholder.
- **Debug mode:** with `?debug=switch` in the URL, show crosshairs at every anchor. Make the active anchor draggable, let the arrow keys nudge it by 0.1%, and add a "Copy config" button that prints the updated `switch.config.ts` values. The user will use this to align the real images.
- **Fallback (Plan B):** if a separate lever layer proves unreliable, support a frame set instead: `switch-frame-0.webp` … `switch-frame-4.webp` for lever positions 0/25/50/75/100%. Crossfade between frames, with overlays still on top. Choose the plan with a config flag.

## 8. Motion system

Define these shared eases in `lib/motion.ts`:
- `out = "expo.out"`
- `pop = "back.out(1.8)"`
- `spring = "elastic.out(1, 0.38)"`
- `soft = "power3.out"`

Wrap the whole hero in one `gsap.context` via `useGSAP` so everything cleans up on unmount.

### 8.1 Intro timeline (on first load, ~3.2s total; nothing blocks interaction after 1.4s)
| t (s) | Element | Animation |
|---|---|---|
| 0.00 | Clouds | opacity 0→1, y +24→0, 1.4s, soft. Far clouds start 0.15s later |
| 0.10 | Nav items | y −16→0, opacity 0→1, stagger 0.06, 0.8s, out |
| 0.20 | Headline | SplitText (lines + chars, lines masked). Chars yPercent 110→0, rotate 8→0, stagger 0.018, 0.9s, out |
| 0.95 | Cloud scribble | DrawSVG 0%→100%, 0.9s, power2.inOut, drawn like a pen in one stroke; then scale 1.04→1, 0.3s, pop |
| 1.00 | Label | y 14→0, opacity, 0.6s |
| 1.10 | Picker tiles | y 32→0, scale 0.96→1, opacity, stagger 0.08, 0.7s, pop |
| 1.45 | Selected tile | ring stroke draws around the tile (SVG rect DrawSVG, 0.5s); check badge scale 0→1, rotate −90→0, pop |
| 1.40 | CTA | scale 0.88→1, opacity, 0.7s, pop |
| 1.60 | Sticker | from y −60, rotate −35, opacity 0 → y 0, rotate −8; 0.8s, spring (like a slapped-on sticker) |
| 1.70 | Trust line | opacity 0→1, letter-spacing 0.2em→0, 0.8s |
| 1.50 | Fan | all cards start stacked at the switch position (x 0, rotate 0, scale 0.82, opacity 0), then deal outward to their rest transforms, stagger from the centre 0.07, 1.0s, out. The switch rises y 80→0 with a slight overshoot (pop) |
| 2.10 | LCD | 3 quick segment flickers (opacity 1/0.2/1 over 0.25s), then the value counts 00→47 (or the exam's value) over 0.8s, `snap: 1`, `steps(24)` feel |
| 2.25 | NOT YET lamp | flicker on (0, 1, 0.3, 1 over 0.35s), then settles into the breathing loop |
| 2.20 | Code card | TextPlugin types the code line by line (1.3s total), with a blinking caret at the end |
| 2.30 | Question card | highlight bar slides from row 1 to row 3 (0.6s, out); the check draws (DrawSVG 0.3s); the "Correct" label fades in |
| 2.40 | Stats | dividers scaleY 0→1 from the top (stagger 0.1); numbers count up: 400 over 1.2s soft, 4 over 0.6s, then "1", "·3", "·7" pop in one by one 0.15s apart, then 12 over 0.8s |

If the user scrolls or clicks during the intro, call `timeline.progress(1)` immediately on that element group so nothing feels stuck.

### 8.2 Idle loops (start after the intro; pause when the hero is off-screen, using ScrollTrigger `toggleActions` or IntersectionObserver)
- **Clouds:** drift x ±40px, 40–70s each, sine.inOut, yoyo, random phases.
- **Fan cards:** float y ±6px, 4–6s, different phases. The switch floats ±3px.
- **NOT YET lamp:** breathing glow, opacity 0.75↔1 and glow size 1↔1.15, 2.4s, sine.inOut.
- **Timer card:** ticks down every second in real time; the colon blinks at 1Hz.
- **Code caret:** blinks at 1.1Hz.
- **Question card:** every 7s, replays the selection (highlight moves 1→3, the check redraws).
- **LCD:** every ~9s (randomised), one quick single-digit flicker. Very subtle.
- **Sticker:** sways ±2° over 5s.

### 8.3 Pointer (desktop with a fine pointer only; use `gsap.quickTo`, 0.6s, power3)
- **Parallax by depth:** far clouds ±6px, near clouds ±12px, headline ±3px, side cards ±14px, switch ±8px.
- **Switch tilt:** rotateY ±7° and rotateX ±5° toward the cursor (container `perspective: 1200px`). The contact shadow shifts the opposite way by ±10px, and the lamp glow intensity rises slightly when the cursor is near.

### 8.4 Micro-interactions
- **Nav links:** a 2px chartreuse underline slides in from the left on hover (`scaleX` 0→1, origin left, 0.35s); on hover-out it exits to the right.
- **"Start free" and CTA:** magnetic pull (max 8px nav / 12px CTA, back to rest with spring on leave). On hover the arrow slides +6px and loops once, and a navy 6% overlay sweeps across left→right (0.45s). On press: scale 0.97, 0.1s. Focus-visible: 3px chartreuse ring plus a 2px navy offset ring.
- **Exam tiles:** hover lifts y −4px and deepens the shadow. Selecting a tile:
  - the ring and check badge animate off the old tile (badge scale 1→0) and onto the new one (badge pop);
  - the fan updates: the LCD recounts to the new value, the reviews chip number rolls (vertical digit roll), and card 2 flips (rotateY 0→90°, swap content, 90→0°, 0.5s total);
  - the CTA does one small "bump" (scale 1→1.04→1).
- **Fan cards (hover):** the hovered card straightens (rotate → 0), lifts y −14px and scales to 1.04; its neighbours push outward 12px. On leave, everything springs back.
- **Code card (hover):** retypes the last line.
- **Reviews card (hover):** the two checkboxes tick one after another.
- **Sticker:** on hover it peels slightly (rotate −8 → −2, scale 1.06, a bigger shadow); on click it does a quick wobble.
- **THE SWITCH (key interaction):**
  - Pointer: Draggable `type: "rotation"` on the lever, bounded between the notYet and ready angles, with inertia.
  - If the lever is released past 55% of the way to READY: it is refused. The lever springs back to NOT YET (spring), the READY lamp flashes chartreuse once for 0.12s then goes dark, the NOT YET lamp double-blinks, and the LCD briefly shows "3/4" before returning to the score.
  - A speech-bubble tooltip appears above the switch for 3s (navy fill, white text, chartreuse link): "Not yet. Setup is under 60%." with the link "See the four rules ↓" (smooth-scrolls to `#rules`).
  - Below 55%, the lever simply eases back.
  - Keyboard: Enter or Space on the focused switch plays the same "attempt" (lever goes 70% of the way, gets refused, springs back).
  - Touch: tapping the switch plays the same attempt.
  - Cursor over the lever: `grab`; while dragging: `grabbing`.

### 8.5 Scroll (ScrollTrigger, scrub 0.8, from hero top to hero bottom)
- **Headline:** y 0→−80, opacity 1→0.35. The scribble rotates 0→4°.
- **Fan cards:** y 0→−60…−140 (different speeds per card); their rotations increase by 40%. The switch scales 1→0.92 and moves y −40.
- **Clouds:** far y 0→−30, near y 0→−70.
- **Stats:** fade 1→0.6.
- **Nav:** after 80px of scroll, it compacts (height 88→64, wordmark 34→28px, solid sky background with a navy 25% bottom shadow). It returns to normal when the user scrolls back to the top. Hide the nav on scroll down and show it on scroll up, after 600px.

### 8.6 Reduced motion
With `prefers-reduced-motion: reduce`: no intro (render the final state), no idle loops, no parallax, no scrub. The timer still updates every second, but with no blink. The switch attempt still works, with an instant snap-back. Picker changes still update content, with opacity fades only.

## 9. Accessibility
- One `<h1>` with the real text "Ready isn't a feeling.". SplitText must keep it readable by screen readers (`aria-label` on the h1, with the split spans `aria-hidden`).
- The scribble, clouds, grain, sticker and fan cards are `aria-hidden`. The switch is a real `<button>` with a live region that announces "Not yet. Setup is under 60%." on each attempt.
- Every interactive element is reachable by keyboard and has visible focus. Touch targets are ≥ 44px.
- Contrast: use only the token pairs in §4.

## 10. Performance
- The LCP element is the headline text, not an image. Target LCP < 2.0s, CLS 0, INP < 150ms, Lighthouse ≥ 95 for performance and accessibility.
- Switch images: AVIF/WebP via `next/image` with `priority`, fixed aspect ratio, `sizes` set for each breakpoint.
- Load GSAP plugins only on the client, all in one bundle. Use `will-change: transform` only on elements while they are animating.
- Pause all loops when the tab is hidden (`document.visibilitychange`) or the hero is off-screen.

## 11. Acceptance checklist
- [ ] At 1440×960 it matches the reference image (composition, colours, type, rotations).
- [ ] The intro plays smoothly at 60fps on a mid-range laptop and never blocks clicks after 1.4s.
- [ ] Switching exams updates the LCD, the reviews count and card 2 with the specified animations.
- [ ] The switch drag, keyboard and touch attempts all refuse, spring back and show the tooltip.
- [ ] Reduced motion, keyboard-only use and a screen-reader pass are all verified.
- [ ] Mobile (375px), tablet (820px) and desktop (1440px, 1920px) layouts are all correct.
- [ ] `?debug=switch` works, and "Copy config" outputs valid config.
- [ ] Everything works on the placeholder switch before any real assets exist.

---

## 12. When you are done: output an ASSET REQUEST

After the build, reply with a section titled **"Asset Request: Readyline hero"** in exactly this format.

**A. Asset table:** file name · where it is used · output size · background · layer notes. Expected at minimum:
1. `switch-base` (lever removed, slot empty, both lamps OFF, LCD window blank grey-green with no digits). 2400×1600.
2. `switch-lever` (lever only: the knurled aluminium handle plus its chrome shaft, same angle and lighting, pointing straight up/neutral). 1200×1600.
3. *(Plan B only)* `switch-frame-0` … `switch-frame-4` (full switch at lever positions 0/25/50/75/100%, lamps OFF, LCD blank).
4. Anything else you decided you need (for example an OG image). Justify each one.

**B. One ready-to-paste image prompt per asset**, in its own code block. Each prompt must:
- say to attach the hero reference image (and, for every asset after the first, `switch-base`) and to match the object exactly: same body shape, seams, screws, lever knurling, engraved "NOT YET" / "READY" labels, camera angle and lighting;
- describe the exact state of the asset (lever position, lamps off, LCD blank);
- require a **flat, even, mid-grey #808080 studio background with no shadow, no floor and no reflections**, so the background can be removed cleanly (the contact shadow is drawn in CSS);
- give the size and aspect ratio, and say "photoreal product render, KeyShot quality, soft key light from top-left, gentle rim light on the aluminium";
- end with the negatives: no text other than the engraved labels, no logos, no extra objects, no glow, no drop shadow, no background gradient.

**C. Post-processing steps:** remove the background (for example with `rembg` or any background remover), trim to the object with 2% padding, export WebP and AVIF, and save to `public/assets/hero/` with the exact file names.

**D. Alignment steps:** open `?debug=switch`, align the lever pivot, the lamps and the LCD overlay, click "Copy config", paste the result into `switch.config.ts`, and set the Plan A/B flag.

**E. Brand style reminder** to paste at the top of every prompt: sky blue #0B5FD9 page, chunky matte warm-white switch body, knurled aluminium lever, tangerine (#FF6A3D) NOT YET lamp, chartreuse (#A6E9C5) READY lamp, grey-green LCD (#B9C4A6).
