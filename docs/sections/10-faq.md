Build brief: Readyline section 10, "Straight answers" (FAQ, for a coding agent)

Build the FAQ section that follows the shop section, to the same award-level standard. Match the attached reference image (Straight_Answers_FAQ_Cards.png). Where this brief and the image disagree, this brief wins.

Everything is built in code (cards, ask box, sticker, clouds). When you are done, output an Asset Request (format at the end). This section is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse
Same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, Lenis).
Same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft), and the Sticker, Clouds and Grain components.
Tokens: cyan #8ED0FF (background) · cloud #F3F8FF (cards) · navy #032D60 · chartreuse #A6E9C5 · slate #4A5B78 · white · sky #0B5FD9.
On cyan, the text is navy (passes AA). The answer text on the cards is slate on cloud (passes AA).
2. Content (data/faq.ts)

The first four are the ones visible in the reference. The next four appear on "Show 4 more", and all of them come from the product spec. Each item has a link for its "Learn more" action.

ts
export const faq = [
  { q: "Is this official?",
    a: "No. We're independent and write from the official exam guide.",
    key: "independent", link: { label: "How we make questions", href: "#trust" } },
  { q: "Are these real exam questions?",
    a: "No. Every question is original, and we never use remembered exam content.",
    key: "original", link: { label: "See the corrections log", href: "#trust" } },
  { q: "How do you decide I'm ready?",
    a: "Four public rules, the same for everyone. You see which ones you've met.",
    key: "Four public rules", link: { label: "See the four rules", href: "#rules" } },
  { q: "What if it's not for me?",
    a: "Refund within 14 days if you started fewer than two mocks.",
    key: "14 days", link: { label: "Read the refund rule", href: "/refunds" } },
  // hidden until "Show 4 more"
  { q: "What do I get for free?",
    a: "Question 1, the 10-question check, points at risk, the section guide and 10 practice questions a day.",
    key: "free", link: { label: "Try question 1", href: "#explained" } },
  { q: "Do I need a Salesforce org?",
    a: "No. Code reading and drills run here. They don't run a real Commerce site, and we say so.",
    key: "No", link: { label: "See code reading", href: "#code" } },
  { q: "Does it work on my phone?",
    a: "Yes, practice is built phone-first. For full mocks we suggest a computer, like the real exam.",
    key: "phone-first", link: { label: "See the mock", href: "#mock" } },
  { q: "Can my company pay?",
    a: "Yes. Every receipt includes company details for expense claims.",
    key: "company details", link: { label: "See guides", href: "#guides" } },
];

The refund rule and the reply time ("within one working day") are placeholders until the user confirms them. Keep them in this file.

3. Layout (desktop 1440, ~900px tall; grows when expanded)
Background: cyan, with 3 flat white clouds at 35% (top-left of centre, bottom-centre-left, right-middle). Film grain at 3%.
Left column (cols 1–4):
eyebrow: General Sans 800, 34px navy: "FAQ";
<h2>: display clamp(64px, 7vw, 116px), navy: "Straight" / "answers." with a chartreuse hand-drawn underline scribble under "answers.";
body: General Sans 500, 28px navy at 85%: "Still stuck? Email us. We reply within one working day.";
new: an "Ask" box above the button: a white input (64px tall, 2px navy border, full radius) with a search icon and the placeholder "Type your question…" (see §5.3);
a navy pill button, 84px tall, with white display 40px text: "Email support".
Right (cols 5–12): a 2×2 card grid, 28px gap.
Cards: cloud fill, 32px radius, a soft shadow (navy at 12%), 40px padding.
Each card has a 64px chartreuse rounded-square badge with a navy display "Q" at the top-left; the question in display 44px navy (up to 2 lines) next to the badge; the answer below it in General Sans 500, 28px slate.
Sticker: a white cloud-shaped sticker, navy display 40px, two lines "no small / print", rotated −8°, overlapping the top-right card's corner.
Under the grid: a navy outlined pill, "Show 4 more ↓", centred under the grid.
4. Components

FaqSection.tsx · FaqCard.tsx · AskBox.tsx · SupportButton.tsx · reused Sticker, Clouds, Grain.

Also output FAQPage JSON-LD (application/ld+json) for all 8 questions in the page head, for search and AI-answer visibility. It must match the visible text exactly.

5. Motion
5.1 Entrance (trigger: section top at 70%)
t	Element	Animation
0.00	Eyebrow	fades in, y 10→0
0.10	h2	SplitText chars, masked; yPercent 110→0, stagger 0.02
0.70	Scribble	DrawSVG underline under "answers.", 0.6s
0.50	Body / ask box / button	stagger 0.08, y 16→0, opacity; the button pops
0.30	Cards	dealt like playing cards: all four start stacked at the grid centre (rotations −8°, 4°, −3°, 7°; scale 0.85), then fly to their grid cells with Flip (0.9s, out, stagger 0.1). Each settles with a tiny overshoot rotation (±1.5° → 0)
+0.2 per card	Q badge	pops (scale 0→1, rotate −90→0, pop)
+0.4 per card	Key phrase	a chartreuse marker highlight sweeps behind the card's key phrase in the answer (a background-size wipe 0→100%, 0.5s, power2.out; 30% height, sitting low like a highlighter)
1.20	Sticker	slap-on: from y −60, rotate −35, scale 1.3 → rest; spring
1.40	"Show 4 more"	fades in
5.2 Card micro-interactions
Hover / focus (desktop):
the card lifts y −8 with a deeper shadow;
a 3px chartreuse inner border fades in;
a ±3° tilt toward the cursor (quickTo, perspective: 1200px);
the Q badge flips to "A" (rotateY 0→180 with a face swap; front "Q", back "A"; 0.4s, power2.inOut);
the link appears at the bottom of the card ("See the four rules →", General Sans 700, 22px navy, underlined), sliding up y 8→0;
the neighbouring cards dim to 90%.
Click / Enter on a card: follows its link. In-page anchors smooth-scroll with Lenis (and section 5's anchor opens rule 3's row if the section supports it).
Touch: the first tap shows the hover state; the second tap follows the link.
5.3 Ask box (the new interaction)
As the user types (debounced 120ms), fuzzy-match the text against each question and answer (simple token scoring; no library needed, or Fuse.js if it's already present).
Matches: the matching cards stay full and their key phrase re-highlights. Non-matching cards fade to 35% and scale to 0.97. The best match pulses its border once. If the best match is one of the hidden 4, expand them automatically.
No match: all cards dim, and a small white bubble appears under the input: "No answer yet. Ask us directly →". Clicking it opens mailto: with the typed question as the subject.
Clearing the input restores everything (Flip, 0.3s).
An aria-live region announces "2 answers match" / "No match. You can email us."
5.4 "Show 4 more"
Clicking it expands the grid to 2×4: the new cards deal in from the bottom (Flip, stagger 0.08) with the same badge pop and marker highlight, and the section grows smoothly (animate the height via Flip on the container).
The button label rolls to "Show less ↑", and the arrow rotates 180°. Collapsing reverses this and smooth-scrolls the grid top back into view if needed.
5.5 Email support button
Magnetic (max 10px); a white 10% sweep on hover; press scales to 0.97. It opens mailto:support@YOURDOMAIN (a placeholder in config).
On hover, a small secondary chip slides out to its right: "Copy email". Clicking it copies the address, the chip morphs into "Copied ✓" for 1.5s, and a toast confirms it.
5.6 Sticker and idle loops
Sticker: on hover it peels (rotate −8 → 0, scale 1.06, a bigger shadow); on click it wobbles.
Idle (in view only): the clouds drift x ±30px over 50–70s; every ~9s one random card's Q badge does a single slow flip to A and back. This stops permanently after the user's first hover.
5.7 Reduced motion

No dealing, flips, tilts, marker sweeps or idle loops: the cards render in place with their highlights already shown. Ask-box filtering (instant opacity), "Show more" (instant) and the buttons still work.

6. Responsive
1024–1279: the grid card question text is 36px and the answers 24px.
768–1023: text on top (the ask box full width), then the grid at 2 columns.
<768:
h2 clamp(52px, 13vw, 72px);
the ask box is full width;
the cards are a single column (questions 30px, answers 20px);
the sticker sits on the first card;
"Show 4 more" is full width;
no tilt; the badge flip happens on tap;
tap targets ≥ 44px.
7. Accessibility
<h2>. Each card is an <article> with an <h3> question and a <p> answer. The whole card is NOT a giant link; it contains a real link (the link), and the card's click handler mirrors it for mouse users.
The badge flip is decorative (aria-hidden).
The ask box is a labelled <input type="search"> with live results. "Show more" is aria-expanded and controls the extra items.
Focus rings: 3px navy with a 2px white offset (on cyan and cloud). Contrast uses token pairs only.
8. Performance
No images. The JSON-LD is rendered on the server. Flip states are captured on demand only. Pause the idle loops off-screen. CLS 0, apart from the user-triggered "Show more" growth.
9. Acceptance checklist
[ ] Matches the reference at 1440 (2×2 grid, sticker, left column), plus the ask box and "Show 4 more".
[ ] Cards deal in; badges pop; key phrases highlight; the hover flips Q→A and reveals the link; links scroll to the right sections.
[ ] The ask box filters, auto-expands for hidden matches, offers email on no match, and announces the results.
[ ] Show more/less works both ways; Email support plus copy email work.
[ ] The FAQPage JSON-LD validates and matches the visible text.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts; 60fps.
10. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 10":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.
B. Optional assets: only if they would clearly improve the section. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must say to attach the hero reference image for style consistency, and end with the negatives: no text, no logos, no extra objects, no drop shadow.
C. Placeholder check: list the support email, the reply-time promise, the refund rule, and any FAQ answer that depends on a decision the user hasn't made yet, so they can be confirmed before launch.

## Where the build differs from this brief

- **Desktop sizes follow the reference image.** At 1440 a card is 436px wide, so a 44px question beside its badge would need three lines. Questions are 39px and answers 27px there, and both shrink with the window. They reach the brief's sizes at 1672 and wider.
- **Links use the page's real names:** `#code` is `#code-reading` and `#mock` is `#full-mock`.
- **Question 5 highlights "10 practice questions a day".** The brief's key phrase, "free", is not in that answer.
- **A match among the hidden four opens them, even when it is not the best match.** Otherwise "2 answers match" could show only one. Clearing the box closes them again, unless the visitor opened them.
- **Enter in the ask box goes to the best answer,** or to the email link when there is none.
- **The match count is also visible** under the box, not only announced.
- **The left column stays in view on desktop** while all eight cards are open, so the ask box keeps its results beside it.
- **The structured data is in the page body,** as the Next.js guide recommends. Search engines read it there too.
- **Cards move with plain GSAP tweens instead of Flip.** Only their position changes.
- **On phones the cards rise one by one** instead of being dealt, because the pile would sit several screens down. "Copy email" is always visible where there is no hover.
- Search is in `src/components/faq/searchFaq.ts`. The text is in `src/data/faq.ts`.
