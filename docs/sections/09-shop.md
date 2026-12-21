# Build brief: Readyline section 9, "Pick your exam guide" (the shop section, for a coding agent)

Build the product-card shop section, to the same award-level standard as the earlier sections. Match the attached reference image (Popular_Exam_Guides_Shop_Section_1.png). Where this brief and the image disagree, this brief wins.

This section introduces a cart that the whole site shares. Everything is built in code. Card 1's cover reuses the hero's ReadySwitch images at a small size. When you are done, output an Asset Request (format at the end).

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Draggable, InertiaPlugin, MotionPathPlugin, TextPlugin, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Sticker, Clouds, Grain, Lcd and ReadySwitch components (with interactive={false} and a size="mini" variant).
Add Zustand (or React context) for the cart store.
Tokens: cloud #F3F8FF (background) · white (cards) · sky #0B5FD9 · navy #032D60 · cyan #8ED0FF · chartreuse #A6E9C5 · tangerine #FF6A3D · paleBlue #E3EFFF · slate #4A5B78.
2. Data (data/products.ts)
ts
export const products = [
  { slug: "b2c-commerce-developer", cloud: "COMMERCE CLOUD", filter: "commerce",
    name: "B2C Commerce Developer", meta: "60 q · 105 min · pass 65%",
    badge: { text: "Most popular", tone: "tangerine" }, cover: "b2c",
    inside: [
      { icon: "layers", label: "400 original questions", tip: "Written and checked twice by certified B2C developers." },
      { icon: "doc",    label: "3 full mocks",           tip: "60 unseen questions each, 105 minutes, no pause." },
      { icon: "book",   label: "Section study guide",    tip: "One page per exam section, linked from every miss." },
      { icon: "check",  label: "Ready verdict",          tip: "Four public rules decide when you're ready." },
      { icon: "code",   label: "Code reading",           tip: "SFRA, ISML and controller snippets, exam-style." },
      { icon: "cal",    label: "1·3·7 reviews",          tip: "Misses come back after 1, 3 and 7 days." },
    ],
    price: 24, currency: "USD", access: "12 months" },
  { slug: "agentforce-sales-consultant", cloud: "SALES CLOUD", filter: "sales",
    name: "Agentforce Sales Consultant", meta: "60 q · 105 min · pass 73%",
    badge: { text: "New", tone: "chartreuse" }, cover: "agentforce",
    inside: [ /* same as above, but replace "Code reading" with
      { icon: "chat", label: "Scenario practice", tip: "Real-world sales scenarios, every option explained." } */ ],
    price: 24, currency: "USD", access: "12 months" },
];
export const voteOptions = [
  { id: "pd",   label: "Platform Developer",      pct: 12 },
  { id: "adm",  label: "Platform Administrator",  pct: 9 },
  { id: "b2ca", label: "B2C Commerce Architect",  pct: 7 },
];

The prices, the badges and the vote options/percentages are placeholders. Keep them in this one file so the user can edit them.

3. Layout (desktop 1440, ~1080px tall)
Background: cloud, with 4 cyan clouds at 40% (top-left, top-right, bottom-left, right-middle). Film grain at 3%.
Header row (cols 1–12):
Left:
eyebrow: JetBrains Mono 28px slate: "POPULAR GUIDES";
<h2>: display clamp(56px, 6vw, 96px) navy: "Pick your exam guide." with a hand-drawn chartreuse underline scribble under "guide.";
subline: General Sans 500, 26px slate: "One payment per exam. 12 months of access. No renewal."
Right (bottom-aligned with the subline):
filter pills, 56px tall, General Sans 700 22px: "All" (active: navy, white text), "Commerce Cloud", "Sales Cloud" (white, 2px navy outline);
then two 64px round arrow buttons: "←" (white, navy outline) and "→" (navy, white).
Card track: a horizontal row of cards, 440px wide each, with 28px gaps, inside a Carousel (§5.4). The order is product cards, then the vote card last.
3.1 Product card anatomy (white, 28px radius, 1px cyan border, soft shadow, 16px padding)
Cover (aspect 16:10, 20px radius, overflow hidden, layered for depth; see §6.3):
b2c: sky-blue tile with 2 faint white clouds; a navy CodeCard (mono, syntax colours) rotated −6°: "server.append('Show'," / "function (req, res, next) {" / " next();" / "}"; the mini ReadySwitch (about 46% of the cover width) at the bottom-right, on NOT YET, LCD "47/60", with a contact shadow.
agentforce: navy tile with 2 clouds (#0A3B78); a white ScenarioCard rotated −4° (mono "SCENARIO", four option rows with grey bars, and the third row chartreuse with "Correct ✓"); a cyan chat bubble behind it with three navy dots.
Cover chips: a white pill with navy mono 18px text (the cloud name) at the top-left; the badge sticker at the top-right (tangerine or chartreuse, navy display 26px, rotated ±6°).
Title: display 40px navy (up to 2 lines).
Meta: JetBrains Mono 20px slate.
"WHAT'S INSIDE": a JetBrains Mono 700 18px navy label, then a 3×2 grid of items. Each item is a 44px cyan-tint (#E6F3FF) rounded icon square with a navy 1.75px line icon (Lucide-style; one set for the whole site) and a label in General Sans 600, 18px navy.
A 2px cyan divider.
Price row: display 76px navy price "$24", with JetBrains Mono 22px slate stacked next to it: "one payment" / "12 months access".
Primary button: a full-width chartreuse pill, 72px tall, with a navy cart icon and display 34px navy text "Add to cart".
Text link: JetBrains Mono 22px navy, underlined: "Try 10 free questions →".
3.2 Vote card (same size)
Cloud fill with a 2.5px dashed slate-40% border.
Cover: a cyan tile with two small white clouds and a big white cloud in the middle, with a navy display "?".
Title: display 44px navy "Which exam next?"; body: General Sans 500, 22px slate: "Vote for the next guide. We'll email you when it opens."
Three option rows (white pill, 2px navy outline, 64px tall): a radio circle, the label in General Sans 800 22px navy, and the percentage in JetBrains Mono 20px at the right.
A full-width navy pill "Vote" (white display 34px), and a JetBrains Mono 18px slate line: "No account needed".
3.3 Footnote

Centred, JetBrains Mono 20px slate: "Tax shown before you pay · refund within 14 days · no auto-renewal".

4. Site-wide cart (new; touches the hero nav)
cartStore: items { slug, name, price, currency }[], with add, remove, has and count. Persist it to localStorage (guarded with try/catch). One of each product at most.
Nav cart button (add it to the hero nav): a 48px round button with a cart icon, placed between "Pricing" and "Start free" (white icon on sky; navy icon when the nav is compact). A chartreuse count badge (navy number) appears when count > 0.
CartDrawer: slides in from the right (a 440px panel, white, a navy 30% backdrop). It contains:
the title "Your cart";
item rows with a mini cover thumbnail (a 64px DOM render of the cover's colour plus its cloud chip), the name, "$24 · 12 months" and a remove "✕";
the subtotal;
the line "Tax shown at checkout";
a chartreuse pill "Checkout" (links to /checkout, a placeholder);
a link "Keep browsing".
Esc closes it; it traps focus; it returns focus to the trigger on close.
Empty state: "Your cart is empty." and a link "Pick an exam guide".
5. Components

ShopSection.tsx · FilterPills.tsx · Carousel.tsx · ProductCard.tsx · covers/B2CCover.tsx · covers/AgentforceCover.tsx · covers/VoteCover.tsx · InsideGrid.tsx · AddToCartButton.tsx · VoteCard.tsx · cart/cartStore.ts · cart/CartButton.tsx · cart/CartDrawer.tsx · cart/FlyToCart.tsx · reused Sticker, Clouds, Grain, ReadySwitch, Lcd.

5.4 Carousel behaviour
The track uses Draggable type: "x" with inertia, bounded, and snap to the card starts. Arrow buttons move by one card (0.6s, power3).
Arrows: disabled (30% opacity, aria-disabled) at either end. Hide both arrows when all cards fit (desktop today: 3 cards fit at 1440). They appear automatically when products are added or the viewport is narrower.
Keyboard: Left/Right arrow keys when the carousel is focused.
A thin progress indicator under the track (a chartreuse bar on a cyan track) shows only when the track overflows.
6. Motion
6.1 Entrance (trigger: section top at 70%)
t	Element	Animation
0.00	Eyebrow	types in
0.10	h2	SplitText chars, masked; yPercent 110→0, stagger 0.015
0.75	Scribble	DrawSVG underline under "guide.", 0.6s
0.50	Subline	words fade up
0.60	Filters + arrows	scale 0.85→1, opacity, stagger 0.05, pop
0.40	Cards	y 80→0, rotateX 14→0 (perspective: 1800px), opacity, stagger 0.12, 1.0s, out
+0.3 per card	Cover contents	cover objects slide in from the edges (code card from the left, the switch from the bottom with a bounce; the scenario card from the left, the bubble pops; the vote cloud scales 0.6→1 and the "?" drops in with a bounce). The badge sticker slaps on (spring)
+0.5 per card	"What's inside"	icons draw their strokes (DrawSVG 0.5s, stagger 0.05); labels fade
+0.7 per card	Price	counts $0 → $24 (0.6s, snap 1)
+0.8 per card	Button / link	the button pops; the link underline draws
1.80	Footnote	fades in
6.2 Idle loops (in view only)
B2C cover: the code card's caret blinks; the mini switch's NOT YET lamp breathes; every ~8s the lever does a tiny "try" wiggle toward READY and springs back.
Agentforce cover: the chat bubble's three dots do a typing bounce (stagger 0.15, loop); every ~7s the correct row replays its chartreuse wipe.
Vote cover: the big cloud floats ±6px over 4s; the "?" tilts ±4°.
Background clouds drift x ±30px over 50–70s.
6.3 Card micro-interactions
Hover / focus-within (desktop):
the card lifts y −10, its shadow deepens, and a 4px chartreuse inner border fades in (as in the reference);
the cover becomes a layered parallax poster: the cover tilts ±6° toward the cursor (rotateX/rotateY via quickTo, perspective: 900px); inside it, the layers shift by depth (background clouds ±4px, the code/scenario card ±10px, the switch/bubble ±16px) and a soft white highlight sheen (a 12% radial) follows the cursor;
the badge sticker peels slightly (rotate toward 0, scale 1.06);
on the B2C cover, the switch lamp brightens.
The neighbouring cards dim to 92% opacity.
"What's inside" items: hover or focus shows a tooltip with the item's tip (white card, navy text, scale 0.95→1, 0.18s); the icon square fills chartreuse.
Price: hovering "$24" shows a tooltip, "Tax shown before you pay · 14-day refund".
"Add to cart" (the key interaction):
on hover: magnetic (max 10px), the cart icon does a little bounce, and a navy 6% sweep runs across;
on press: scale 0.97;
on click:
FlyToCart: a clone of the card's cover (scaled to 64px, 12px radius) flies from the cover to the nav cart button along a curved arc (MotionPath with an auto-generated control point above the midpoint, 0.8s, power2.inOut). It shrinks to 0.3 and fades at the end. If the nav is off-screen, it flies to the top-right corner and a mini cart toast appears there instead;
the nav cart button bumps (scale 1→1.25→1, back.out(3)), and the badge count rolls up;
the button morphs (Flip on the label) into "In cart ✓": the chartreuse fill stays, a navy check draws in, and a small "View cart" text link appears under it, replacing "Try 10 free questions" for this card;
clicking "In cart ✓" or "View cart" opens the CartDrawer;
an aria-live message announces "B2C Commerce Developer added to cart. 1 item."
"Try 10 free questions →": the underline retracts and redraws, and the arrow nudges +4. It links to /exams/{slug}#check.
Filter pills: clicking one slides the navy active pill (Flip, shared background). The cards filter with Flip: hidden cards scale to 0.9 and fade out, and the remaining cards slide into place (0.5s, power3, stagger 0.04). The vote card always stays visible at the end. The URL updates (?guides=commerce) without scrolling. The filters are aria-pressed buttons.
6.4 Vote card interactions
Selecting a row fills its radio (pop) and gives it a navy fill with white text.
Vote:
the button shows a loading spinner (0.4s);
results reveal: each row grows a result bar behind its label (chartreuse for the user's choice, cyan for the others; width = percentage, scaled so the top option fills about 70%), and the percentages count up;
the button morphs into "Thanks! Want an email when it opens?";
an inline email field slides open with a small navy "Notify me" pill. It is optional and never blocks anything.
POST to /api/vote (a placeholder route that returns updated percentages), with a local fallback if the route is missing. One vote per device (localStorage). On return visits, the card shows the results state directly.
The vote rows are a radiogroup; the results are announced politely.
6.5 Cart drawer motion
The backdrop fades to 30%. The panel slides in (xPercent 100→0, 0.45s, power3). The items stagger in (y 10→0).
Remove: the item collapses (height and opacity, 0.3s), the subtotal rolls, and the badge count rolls down. On the matching product card, "In cart ✓" morphs back to "Add to cart".
Close: reverses the opening.
6.6 Reduced motion

No entrances, counting, drawing, poster tilt, sheen, fly-to-cart, idle loops or carousel inertia (snap instantly). Add to cart, the drawer, filters (instant swap) and voting (results shown instantly) all still work, with opacity fades only.

7. Responsive
1024–1279: cards at 380px. The track overflows, so the arrows and the progress bar appear.
768–1023: the header stacks (headline above, filters and arrows below). Cards at 340px, swipeable.
<768:
h2 clamp(48px, 12vw, 64px);
the filter pills scroll horizontally;
the arrows are hidden (swipe only), with the progress bar shown;
cards at 84vw with a peek of the next card;
the cover poster-tilt is off; the cover objects do a gentle scroll-linked parallax instead;
the CartDrawer opens full-screen from the bottom;
the fly-to-cart target is the nav cart button (which stays visible in the compact nav);
tap targets ≥ 44px.
8. Accessibility
<h2> for the section. Each product is an <article> with an <h3>.
The cover is decorative (aria-hidden), with its cloud name and badge repeated as text in the card.
"Add to cart" has the accessible name "Add B2C Commerce Developer to cart, 24 dollars"; after adding, it becomes "In cart. Open cart".
The carousel is a region with aria-roledescription="carousel", and the cards are groups labelled "1 of 3".
The drawer is a dialog with a focus trap. The vote card is a radiogroup.
Focus rings: 3px chartreuse with a 2px navy offset. Contrast uses token pairs only.
9. Performance
Covers are DOM/SVG. Only the mini switch uses the hero's cached images (lazy here).
Card hover tweens use quickTo. will-change only during hover and tweens.
The cart state hydrates without layout shift: reserve the badge space in the nav.
Pause the loops off-screen. CLS 0.
10. Acceptance checklist
[ ] Matches the reference at 1440 (two product cards plus the vote card, hover state on card 1).
[ ] Add to cart: the fly animation, the nav badge, the button morph, the drawer, and remove (which syncs the card back). The cart persists across reloads.
[ ] Filters re-layout with Flip; the vote card always stays; the URL updates.
[ ] Carousel: drag, inertia and snap; arrows hidden when everything fits and shown when it overflows; keyboard works.
[ ] Vote: select, vote, results bars, the optional email field; one vote per device; fallback if there's no API.
[ ] The cover poster parallax and the idle loops work; tooltips work.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps; CLS 0.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 9":

A. Required assets: this section should need no new assets. The covers are built in code, and the mini switch reuses the hero's switch-base / switch-lever (or the Plan B frames). Confirm this.
B. Optional assets: only if they would clearly improve the shop. For example, og-guide-{slug}.png share images (1200×630) for each product page. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must:
say to attach the hero reference image (and the section 9 reference for the cover composition);
use the brand colours (sky #0B5FD9, navy #032D60, chartreuse #A6E9C5, tangerine #FF6A3D, cloud #F3F8FF);
quote any text exactly;
end with the negatives: no Salesforce logo, no star ratings, no fake reviews, no gradients, no extra text.
C. Placeholder check: list every placeholder in data/products.ts and the vote options (prices, badges, percentages, product names) so the user can replace them with real values before launch.
