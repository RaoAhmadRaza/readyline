# Build brief: Readyline section 3, "Read code like the exam does" (for a coding agent)

Build the code-reading section that follows section 2, to the same award-level standard. Match the attached reference image (Read_Code_Like_the_Exam_Does.png). Where this brief and the image disagree, this brief wins.

Everything is built in code: the editor, the syntax highlighting, the question panel, the "what happens" diagrams, the clouds and the sticker. The code must be real, selectable text, never an image. When you are done, output an Asset Request (format at the end). This section is designed to need no image assets.

Do not generate images. Do not use stock images or external image URLs.

1. Reuse from earlier sections

Use the same stack (Next.js App Router, TypeScript, Tailwind, GSAP 3 + @gsap/react, ScrollTrigger, SplitText, DrawSVG, Flip, TextPlugin, Lenis). Reuse the same tokens, fonts, lib/motion.ts eases (out, pop, spring, soft) and the Sticker, Clouds and Grain components. Reuse the answer-row states from section 2's QuestionPhone, and extract them into a shared AnswerOption component if you haven't already.

Tokens: sky #0B5FD9 · navy #032D60 · editor navy #021F45 · cloud #F3F8FF · cyan #8ED0FF · chartreuse #A6E9C5 · tangerine #FF6A3D · white · paleBlue #E3EFFF · slate #4A5B78.

Fonts: display Cabinet Grotesk Extrabold · UI General Sans · code JetBrains Mono (ligatures off).

2. Fixes to the reference image
Line 2 in the image reads getVieewData. The correct code is res.getViewData().
The image shows only two answers, and the reason "that's server.replace" is visible before answering. Build a real exam-style question instead: four options in a 2×2 grid, with reasons hidden until the user answers (the spec's rule: no explanation before an answer).
3. Layout (desktop 1440, ~900px tall, navy #032D60 background)
Two faint navy-lighter clouds (#0A3B78, solid, no blur): top-right, partly cropped, and bottom-left.
Film grain at 4%.
12-column grid, 120px gutters.
Left text column (cols 1–5), vertically centred:
eyebrow: JetBrains Mono 30px, cyan, "CODE READING · B2C";
<h2>: display clamp(56px, 6vw, 92px), white, two lines: "Read code like" / "the exam does.";
body: General Sans 500, 32px, paleBlue, max 26ch: "Most of the B2C exam is code and data. Practise reading it.";
chip row: three pills, cyan fill, navy JetBrains Mono 700 26px, 60px tall: "SFRA" "ISML" "Controllers". These are tabs (see §4.1).
Right (cols 6–12): the CodeQuestion card, about 960px wide, made of two parts joined into one shape:
Editor (top): editor navy #021F45, a 2px cyan border at 60% opacity, top corners 28px.
Top bar, 80px: three white window dots, a vertical divider, the file tab (JetBrains Mono 30px, paleBlue, e.g. "Product.js"), and at the right a cyan pill with navy mono 26px text "cartridge: app_custom".
Code area: a line-number gutter (paleBlue at 70%, right-aligned) with a 2px divider, then the code in JetBrains Mono 30px, line-height 1.45.
Question drawer (bottom): cloud #F3F8FF, bottom corners 28px. The question is set in General Sans 800, 40px, navy. Under it, the 2×2 answer grid (gap 16px), then a "what happens" strip (hidden until answered).
Sticker: chartreuse pill sticker "B2C only" (navy display 30px), rotated −12°, overlapping the editor's top-left corner.
Syntax theme (build-time highlighting with Shiki and a custom theme)
Token	Colour
keywords and called functions (server.append, function, var, module, isdecorate)	chartreuse #A6E9C5
strings and attribute values	cyan #8ED0FF
identifiers and punctuation	white
comments	paleBlue at 60%
ISML tags	chartreuse; attributes white; values cyan
4. Content (three samples; the chips switch between them)

Each sample has a file tab, code, one question, four options (exactly one correct, each with a reason), per-line annotations, and a "what happens" diagram. Store everything in data/codeSamples.ts.

Sample A: "Controllers" (default)
Tab: Product.js
Code:
js
server.append('Show', function (req, res, next) {
    var viewData = res.getViewData();
    viewData.promo = 'WINTER10';
    res.setViewData(viewData);
    next();
});
Question: "What does server.append do here?"
Options:
✅ "Runs after the base route and adds data" — reason: "The base Show runs first, then this adds promo to its data."
"Replaces the base route" — reason: "That's server.replace."
"Runs before the base route" — reason: "That's server.prepend."
"Creates a brand-new route" — reason: "That's server.get, with a new route name."
Line annotations:
"Hooks onto the existing Show route instead of replacing it."
"Reads the data the base route already prepared."
"Adds your own field."
"Saves it back so the template can use it."
"Passes control to the next step."
What-happens diagram: a horizontal flow of nodes: GET Product-Show → base Show · app_storefront_base → + append · app_custom → render (with promo). After answering, hovering a wrong option previews its flow in a ghost style: for replace, the base node is struck out; for prepend, the append node moves before base; for a new route, a separate branch appears.
Sample B: "ISML"
Tab: productDetails.isml
Code:
html
<isdecorate template="common/layout/page">
    <isinclude template="product/components/price" />
    <isprint value="${pdict.product.productName}" encoding="htmlcontent" />
</isdecorate>
Question: "What does isdecorate do here?"
Options:
✅ "Wraps this content in the page layout" — reason: "The layout's isreplace slot is filled with this content."
"Includes the layout at this point" — reason: "That's isinclude."
"Redirects to the layout template" — reason: "Nothing redirects. The layout wraps this content."
"Caches the page for faster loads" — reason: "That's iscache."
Line annotations:
"Uses page.isml as the outer frame."
"Drops in the price component here."
"Prints the product name, HTML-encoded."
"Ends the wrapped content."
What-happens diagram: nested boxes. An outer box page.isml (layout) contains an inner slot isreplace, and the content block your content slides into the slot.
Sample C: "SFRA"
Tab: fullProduct.js
Code:
js
var base = module.superModule;

function fullProduct(product, apiProduct, options) {
    base.call(this, product, apiProduct, options);
    product.badge = apiProduct.custom.badge;
    return product;
}

module.exports = fullProduct;
Question: "What does module.superModule give you?"
Options:
✅ "The same file from the next cartridge in the path" — reason: "It loads the next cartridge's version, so you can extend it."
"The parent class of Product" — reason: "It's a file lookup, not class inheritance."
"The first cartridge's version of the file" — reason: "It looks to the right in the path, not the start."
"Always the app_storefront_base copy" — reason: "Only if that is the next cartridge in the path."
Line annotations:
"Loads the next cartridge's fullProduct.js."
"(blank)"
"Same signature as the base model."
"Runs the base model first."
"Adds a custom attribute."
"Returns the extended model."
"(blank)"
"Exports it under the same path."
What-happens diagram: a cartridge-path chain of three chips, app_custom → plugin_wishlists → app_storefront_base. An arrow travels from app_custom one step to the right and lights up the next chip, labelled "superModule".

Every sample's cartridge pill reads "cartridge: app_custom".

5. Components
CodeReadingSection.tsx — the section shell, layout and scroll triggers.
SampleTabs.tsx — the chips as a role="tablist"; each chip is role="tab" with aria-selected and controls a tabpanel. Arrow keys move between tabs. The active chip is white with navy text; inactive chips are cyan.
CodeEditor.tsx — top bar, gutter, highlighted code (Shiki HTML generated at build time), hover-line highlight, line annotations, copy button.
CodeQuestion.tsx — question, 2×2 AnswerOption grid, aria-live result, "Try again".
WhatHappens.tsx — SVG/DOM diagrams for the three samples, with the main flow plus the previews for each wrong option.
Sticker, Clouds, Grain — reused.
Answer option states (same as section 2)
idle — white fill, 2px navy border, General Sans 800, 26px navy label; reason hidden.
selected-correct — chartreuse fill, "Correct ✓" at the right, the reason appears under the label (JetBrains Mono 20px, navy at 80%).
selected-wrong — 2px tangerine border, a tangerine dot and "Not quite", with the reason shown.
revealed — once anything is selected, every option shows its reason. The correct option is always highlighted chartreuse.
A "Try again ↺" link resets to idle.
6. Motion

Use one useGSAP context. Pause the loops off-screen.

6.1 Entrance (trigger: section top at 70% of the viewport)
t (s)	Element	Animation
0.00	Eyebrow	typed in like a terminal (TextPlugin, 0.6s) with a blinking cyan block caret that disappears after 1.5s
0.15	h2	SplitText lines + chars, masked; yPercent 110→0, stagger 0.018, 0.9s, out
0.55	Body	words fade up, stagger 0.015
0.75	Chips	scale 0.8→1, opacity, stagger 0.08, pop
0.20	Editor	"window opens": the top bar fades in (0.3s), then the code area expands (clip-path inset from the bottom, 0.6s, out)
0.70	Code	typed in line by line: each line reveals its characters in steps (about 0.022s per character, max 0.5s per line), the line number pops as each line starts, and a white caret follows the typing and blinks at the end
0.40	Sticker	slap-on: from y −70, rotate −45, scale 1.3 → rest; spring
after code	Question drawer	slides out from under the editor (yPercent −100→0 inside a clipping wrapper, 0.7s, out)
+0.2	Options	y 14→0, opacity, stagger 0.07

The typing layer is aria-hidden. The real code is present in the DOM from the start, visually hidden until it is revealed, so screen readers and copy always get the full text.

6.2 Scroll (scrub 0.8)
The editor card moves y +40 → −40 relative to the text (parallax).
The clouds move y −30 / −60.
The sticker rotates −12° → −6°.
6.3 Micro-interactions
Chips / tabs (switching samples):
The active chip pill slides between chips using Flip (a shared background element), 0.45s.
The current code collapses line by line from the bottom (stagger 0.03, opacity and y −6), the tab label rolls vertically to the new file name, and the new code types in fast (2× speed).
The question drawer crossfades its question and options (0.35s), and the answer state resets to idle.
The diagram resets.
Editor:
Hover a line: a full-width highlight bar (paleBlue at 6%) with a 3px chartreuse left marker in the gutter.
Line annotations: locked before answering. Hovering shows a small paleBlue mono hint, "Answer first to unlock line notes", at most once. After answering, hover or focus shows the annotation bubble at the right edge of that line (white card, navy General Sans 18px, a small pointer, scale 0.95→1, 0.18s).
"Walk through" button in the top bar (appears after answering, a small chartreuse pill "Walk through ▶"): steps a playhead line by line. Each line highlights in turn and shows its annotation for 1.4s, with a progress bar under the top bar. Clicking again or pressing Esc stops it.
Copy button: appears top-right inside the code area on hover (an icon button). On click: a checkmark morph and a "Copied" toast (bottom of the editor, 1.6s).
Window dots: on hover they recolour to tangerine / chartreuse / cyan (playful, purely decorative).
Cartridge pill: a tooltip on hover/focus: "Your code lives in app_custom, which sits left of app_storefront_base in the cartridge path." This links back to the cartridge question in section 2.
Border spotlight (desktop): a 2px cyan border whose segment nearest the cursor brightens to chartreuse (a radial mask on the border only; no outer glow). Use quickTo, 0.4s.
Answer options:
hover: border goes navy → sky blue and the option lifts y −2;
press: scale 0.98;
answer: the same state animations as section 2. The correct option fills chartreuse with a left-to-right wipe (clip-path, 0.4s), the check draws (DrawSVG), and 6 chartreuse spark lines burst. A wrong choice shakes x ±5 for 3 cycles;
reasons reveal on all options (stagger 0.06, height via a grid-rows 0fr→1fr trick).
The aria-live region announces "Correct: runs after the base route and adds data." or "Not quite. The answer is: …".
What happens (after answering):
The diagram row expands under the options (0.5s).
Sample A: a chartreuse dot travels along the flow path (MotionPath along the connector line, 1.8s, power1.inOut). Each node lights up as the dot arrives, and the last node pops "+ promo". A "Replay ▶" link runs it again. Hovering a wrong option previews that option's flow in a ghost style (paleBlue dashed outlines), and moving off restores the real flow.
Sample B: the "your content" block lifts and drops into the layout's isreplace slot (spring), and the slot outline draws first (DrawSVG).
Sample C: the arrow travels app_custom → plugin_wishlists, and that chip lights up chartreuse with a "superModule" tag (pop).
Sticker: on hover it peels (rotate −12 → −4, scale 1.06, a bigger shadow); on click it wobbles.
Pointer parallax (fine pointer only): the editor card tilts ±3° toward the cursor (perspective: 1800px), and the clouds move ±10px.
6.4 Reduced motion

No typing (code shown in full), no window-open animation, no scrub, no parallax, no spotlight, no spark burst, and no travelling dot (diagrams appear in their final state). Tabs, answers, annotations and the walk-through still work, using instant changes and opacity fades only.

7. Responsive
1024–1279: code font 24px; the editor takes 7 columns.
768–1023: text on top, editor full width below; code font 20px; answer grid stays 2×2.
<768: code font 15px in a horizontally scrollable <pre> (no wrapping; fade masks at the left and right edges show it scrolls); the answer grid becomes one column; the diagram becomes vertical; the chips scroll horizontally; the walk-through shows annotations under the editor instead of at the right edge; no spotlight or parallax; tap targets ≥ 44px.
8. Accessibility
<h2> for the title. The code is in <pre><code> with real text and a language label for assistive technology.
Tabs follow the ARIA tabs pattern. The answers are a fieldset with a legend (the question) and radios.
Annotations are reachable by keyboard: each line is focusable (tabindex="0") with aria-describedby pointing to its annotation, but only after the answer is given.
Diagrams have a text alternative (a visually hidden sentence describing the flow).
Visible focus rings (3px chartreuse plus a 2px white offset on navy). Contrast uses token pairs only.
9. Performance
Shiki runs at build or server time, so no highlighter ships to the client.
No images. Clouds are inline SVG.
Initialise the timelines when the section is within 1 viewport. Use will-change only while tweening. CLS 0: reserve the editor height for the longest sample (Sample C, 8 lines) so switching tabs never shifts the layout.
10. Acceptance checklist
[ ] Matches the reference at 1440, with getViewData spelled correctly and four options in a 2×2 grid.
[ ] No reason or annotation is visible before an answer.
[ ] All three tabs work, with correct code, questions, reasons, annotations and diagrams.
[ ] The walk-through, copy, cartridge tooltip, spotlight, wrong-option previews and replay all work.
[ ] Keyboard-only, screen-reader and reduced-motion passes; 375 / 820 / 1440 / 1920 layouts.
[ ] 60fps; no layout shift when switching tabs.
11. When you are done: output an ASSET REQUEST

Reply with a section titled "Asset Request: Section 3":

A. Required assets: this section is designed to need none. Confirm that, or justify any you added.
B. Optional assets: only if they would clearly improve the section. For each: file name · where it is used · size · background · notes, plus a ready-to-paste image prompt in its own code block. Each prompt must say to attach the hero reference image for style consistency, and must end with the negatives: no text, no logos, no extra objects, no drop shadow.
C. Content check: list every technical claim in data/codeSamples.ts (the questions, the correct answers and the reasons) so the user can have a B2C expert verify them before launch.
