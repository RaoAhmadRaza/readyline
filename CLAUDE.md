# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

---

# Project: Salesforce practice-exam portal

**Status: building the landing page, one section at a time.** The user supplies each section's reference image, animations and microinteractions. Build only the section supplied, then wait for the next one.

**Run:** `npm run dev` (http://localhost:3000), `npm run lint`, `npx tsc --noEmit`, `npm run build`. This Next.js version is newer than most training data: follow `AGENTS.md` and read the matching guide in `node_modules/next/dist/docs/` before writing code. `npm test` covers the switch logic. Supabase and payments are not installed yet.

**Brand: Readyline.** Colours and type live in `src/app/globals.css`; shared eases in `src/lib/motion.ts`. New sections reuse them.

| Landing section | Brief | Reference | Code |
|---|---|---|---|
| 1. Hero | `docs/sections/01-hero.md` | `references/readyline/01-hero.png` | `src/components/hero/` |
| 2. Every option explained | `docs/sections/02-explained.md` | `references/readyline/02-explained.png` | `src/components/explained/` |
| 3. Code reading | `docs/sections/03-code-reading.md` | `references/readyline/03-code-reading.png` | `src/components/reading/` |
| 4. See it work | `docs/sections/04-see-it-work.md` | `references/readyline/04-see-it-work.png` | `src/components/see-it-work/` |
| 5. Four rules | `docs/sections/05-rules.md` | `references/readyline/05-rules.png` | `src/components/rules/` |
| 6. Home screen | `docs/sections/06-home-bento.md` | `references/readyline/06-home-bento.png` | `src/components/home/` |
| 7. Full mock | `docs/sections/07-full-mock.md` | `references/readyline/07-full-mock.png` | `src/components/mock/` |
| 8. Trust | `docs/sections/08-trust.md` | `references/readyline/08-trust.png` | `src/components/trust/` |
| 9. Shop and cart | `docs/sections/09-shop.md` | `references/readyline/09-shop.png` | `src/components/shop/`, `src/components/cart/` |
| 10. FAQ | `docs/sections/10-faq.md` | `references/readyline/10-faq.png` | `src/components/faq/` |
| 11. Final CTA and footer | `docs/sections/11-final-cta.md` | `references/readyline/11-final-cta.png` | `src/components/final/` |

**Landing page motion rules**

- The section brief overrides the 3D and motion tools named in sections 6, 8 and 10. The hero uses layered 2D, so no Three.js.
- Give each motion source (scroll, pointer, idle, intro or hover) its own wrapper element, so two never animate the same transform.
- GSAP writes the LCD digits, typed code and stat numbers directly. Keep the React values behind them constant.
- Inside `gsap.matchMedia`, don't wrap callbacks in `contextSafe`: the two contexts end up holding each other and cleanup overflows the stack.
- Below the hero, start animation setup only when `useIsNear(scope)` (`src/lib/useIsNear.ts`) is true, as `useExplainedMotion.ts` does. Otherwise every new section slows the first load on phones.
- A section that pins reserves its scroll distance in CSS (`min-height`, as `home.css` does). Otherwise a reload lands in the wrong section. `tests/pin-space.test.mjs` compares the two.
- The page has one sky. Put `<Sky tone="…" />` (`src/components/sky/`) first in each section; never add other background clouds. Its clouds are fixed to the screen, so a `transform` or `filter` on the section itself would break them.
- On phones, text visible on first load enters with CSS (`data-early`), not JavaScript. This keeps the largest paint under 1 s.

**Parallel sessions: one section each**

Sessions run side by side, each in its own copy: `claude --worktree section-<n>`, then `npm install`.

- Work only in `src/components/<section>/`, plus its brief in `docs/sections/`, its reference image and its `tests/` file.
- Preview on port 3000 + the section number: `npm run dev -- -p 3003` for section 3. Stop only servers you started.
- In `src/app/page.tsx`, add only your import and your one line, in page order. Don't reorder the rest.
- Don't change other sections, `globals.css`, `layout.tsx`, `src/lib/`, `package.json` or this file. If you need a change there, describe it in your final message. Import shared pieces; don't copy them.
- Prefix your CSS classes with the section name (`.explained-…`) and put them in `@layer components`.
- `@property` applies to the whole page. Prefix the names you register with the section name (`--explained-thumb`, never `--x`).
- Scope ScrollTriggers and selectors to your own root element. Don't pin the screen unless the brief says so: pinning moves everything below it.
- Commit on your own branch only after the user approves the section. Sections are merged into `main` one at a time, in page order, with the whole page tested after each.

## 5. What we are building

**Read `docs/product-spec.md` before building any feature.** It holds the detailed rules, every screen, the free and paid split, and the launch decision for all 116 audited features.

A practice portal for Salesforce certification exams. It should look premium, move well and feel instant. The research behind it is in `salesforce-portal-report.html` (91 portals compared) and `salesforce-portal-features.csv` (every feature found).

**The path a learner takes**

1. Answer question 1 on the exam page, with no account.
2. Finish a 10-question check.
3. See the points at risk in each exam section.
4. Get a dated study plan. Offer the account here, not earlier.
5. Study and drill weak sections. B2C Commerce Developer also gets code drills.
6. Missed questions return after 1, 3 and 7 days.
7. Take a full timed mock. Paid access starts here.
8. Get a "ready" or "not yet" verdict. Ready means two unseen mocks in a row at 10 points above the pass mark, with no section under 60%.

**Candidate exams** (recheck against the official exam guide before publishing)

| Exam | Questions | Time | Pass | Section weights |
|---|---|---|---|---|
| Agentforce Sales Consultant (Sales-Con-201) | 60 + up to 5 unscored | 105 min | 73% | Sales Lifecycle 20, Consulting & Implementation Strategies 25, Practical Application 24, Data Management 18, Predictive & Generative AI 13 |
| B2C Commerce Developer (Comm-Dev-101) | 60 + 5 unscored | 105 min | 65% | Setup 11, Work With a B2C Site 12, Data Management Using Business Manager 24, Application Development 53 |

**Content rules**

- Write original questions only. Never use real, remembered or "dumped" exam questions, and never copy from another portal.
- Support questions with one right answer and with several.
- Spread right answers evenly across positions. Always picking B must never pass.
- Show a "not affiliated with Salesforce" notice. Keep "Salesforce" out of the brand name, and don't use its logo or mascots.
- No invented numbers, reviews, customer logos or pass rates. No fake countdowns.

**Still open: ask, don't assume**

- Which exam comes first
- What is free and what is paid (suggested: $19–29, one payment, 12 months, no renewal)
- Payment provider
- Who writes and checks the questions

## 6. Stack

| Part | Use | Where | Why |
|---|---|---|---|
| Framework | Next.js (App Router), React, TypeScript | Everything | Public pages are prebuilt, so they open fast and Google can read them |
| Styling | Tailwind CSS, with our own design tokens | Everything | One source for colour, type and spacing |
| Controls | Base UI | Dialogs, tabs, menus, radios, checkboxes, tooltips | Keyboard and screen-reader support without a pre-made look |
| App motion | Motion (`motion/react`) | Practice, mock, results, progress | Small, interruptible state changes |
| Scroll motion | GSAP + ScrollTrigger | Home page only | Long scroll sequences; loaded only there |
| 3D | Three.js through React Three Fiber | Home hero; see section 10 | The one memorable moment |
| Data and sign-in | Supabase (Postgres, Auth) | Accounts, questions, attempts, progress | Database and sign-in in one place |
| Payments | Stripe **or** Paddle, undecided | Checkout | First check which one supports the business's country |
| Hosting | Vercel | Everything | Built for Next.js |

**Not using:** Go (it speeds up servers, not the interface; reconsider only if a measured server bottleneck needs it), a second component system, or a second animation library for the same job.

**Speed and safety rules**

- Show a selected answer immediately and save it in the background. If the save fails, keep the answer, retry and tell the learner.
- Load the next questions before the learner reaches them.
- Never load GSAP, Three.js or large images on practice or mock screens.
- Keep answer changes to about 0.2 s. Keyboard actions do not wait for animation.
- Mock answers, scoring and the deadline live on the server. Never send the right answers to the browser before the mock is submitted.
- Turn on row-level security for every Supabase table. Learners can read only their own attempts.
- Host the database close to most learners.
- Targets on a mid-range phone: main content visible within 2.5 s, response to a tap within 200 ms, layout shift under 0.1.

## 7. How design work runs

1. **Plan.** `superpowers:brainstorming`, then a short written plan: one display font, one body font, 4–6 colours, the layout of each section and **one** special moment.
2. **Wait for the user's OK** on that plan.
3. **Set the look once.** `/hallmark:hallmark` with a "custom" direction, starting with one real screen. When the user approves it, say "lock the system" so the rules are saved in `DESIGN.md` at the project root.
4. **Build everything else from `DESIGN.md`.** It overrides the taste of any other skill.
5. **Review** with the checks in section 11.

Build in this order: question screen, results, home page, then the rest.

**When skills disagree**

- Hallmark owns the look. `design-taste-frontend`, `frontend-design:frontend-design` and Astryx are alternatives, not additions. Use one only if the user picks it.
- 21st.dev, Meng To and Hairline supply pieces. Restyle each piece to `DESIGN.md`.
- Motion and GSAP never animate the same element.
- If a skill's suggestion breaks a rule in section 5, 6, 9 or 10, the rule here wins.

## 8. Section-by-section map

"Build" lists the parts. "Skills" lists what to use and for what.

### Public pages

| Section | Build | Skills | Why, and limits |
|---|---|---|---|
| **Home: hero** | Headline, one button to question 1, 3D scene or AI-made still | `hallmark` (layout), `threejs-react-three-fiber`, `threejs-lighting`, `threejs-materials`; Meng To `web-design/add-mouse-driven-orbit`, `web-design/light-threejs-backgrounds` | The special moment. Text and button work before the 3D loads |
| **Home: how it works** | Scroll story: check → weak areas → plan → ready | `gsap-scrolltrigger`, `gsap-timeline`, `gsap-react`; Meng To `web-design/gsap-scrolltrigger-storytelling` | Explains the product by showing it. One pinned sequence at most; a plain stacked version on phones |
| **Home: exams and features** | Exam cards, real product screens | `21st:21st-ui-reference`, `hairline-create`; Meng To `web-design/gradient-border-flashlight` | Real screens, not mock statistics. Avoid a grid of identical icon cards |
| **Header, footer** | Base UI Navigation Menu, Drawer on phones | `21st:21st-ui-reference`, `gestures` (phone drawer) | Same on every public page. Not shown during a mock |
| **Exam page** | Question 1 near the top, exam facts, section weights, FAQ (Accordion) | `hallmark`, `dataviz` (weights), `rampstack-seo:seo-onpage`, `seo-aeo-geo-ultimate:seo-schema` | The main page people find through Google. Prebuilt, no 3D |
| **Section guide** | Reading column, contents list, short check after each topic | `impeccable typeset`, `rampstack-seo:content-and-copy` | Comfortable reading. Almost no motion |
| **Method, corrections, updates** | Plain text, dated entries | `impeccable clarify` | Builds trust. Every claim must be true and dated |
| **Pricing and refund** | One offer, what is included, refund terms, FAQ | `21st:21st-ui-reference`, `impeccable layout`; `stripe:stripe-best-practices` if Stripe is chosen | Clear total price. No countdowns or false discounts |

### Learning app

| Section | Build | Skills | Why, and limits |
|---|---|---|---|
| **Practice question** | Radio Group for one answer, Checkbox Group for several; progress, flag, explanation panel | `impeccable shape`, `emil-design-eng`, `animate`, `ecc:motion-patterns`, `interrupt-ui` | The most-used screen, so it gets the most care. Number keys select, Enter confirms. Never use colour alone for right and wrong. No generated images, GSAP or 3D |
| **Timed mock** | Timer, question grid, flags, review page, submit dialog | `impeccable shape`, `impeccable harden`, `remove-animations` | Calm, close to the real exam. Must survive a refresh or lost connection. No feedback until submitted |
| **Results** | Score, pass mark, section bars, verdict, one next step | `choreograph`, `animate`, `dataviz`, `impeccable delight` | The emotional moment: score counts up, weak sections appear, next step arrives. Under 2 s and skippable. Calm, not festive, for a "not yet" |
| **Progress** | Section strength, mock history, readiness | `dataviz`, `impeccable layout` | Answers "am I ready?" first. No decorative charts |
| **Study plan and reviews** | Exam date, today's list, reviews due on days 1, 3 and 7 | `impeccable shape`, `21st:21st-ui-reference` | Opens on today's work. Missing a day never causes guilt messages |
| **B2C code drills** | Code reading, spot-the-bug, fill the gap | `impeccable shape`, `ecc:accessibility` | More than half of that exam is Application Development. Choose an editor only when drills need typing |
| **Sign-in and first run** | Email sign-in, choose exam and date | `impeccable onboard`, `supabase:supabase` | Asked for after the 10-question check. Keep the guest's answers |
| **Account and checkout** | Plan, receipts, delete account | `supabase:supabase`; `stripe:stripe-best-practices` and `stripe:test-cards` if Stripe is chosen | Give access only after the server confirms payment |
| **Empty, loading, error** | Illustration, one sentence, one action | `hairline-create`, `impeccable harden`, `break-ui` | A good place for an interactive line figure. The message must make sense without it |
| **Toasts and dialogs** | Base UI Toast, Dialog, Alert Dialog | `emil-design-eng`, `interrupt-ui` | Use Base UI Toast, not Sonner as well. Never cover an answer |
| **Badges and milestones** | Section mastered, ready badge | Meng To `illustration/illustration-vintage-emblem`, `3d/relight-painted-surfaces` | Must not resemble a Salesforce certificate or badge |

### Every screen

| Job | Skills |
|---|---|
| Phone layout and touch | `mobile-native`, `impeccable adapt`, `gestures` |
| Accessibility | `ecc:accessibility`, `impeccable audit` |
| Database tables and queries | `supabase:supabase-postgres-best-practices` |
| Next.js structure | `ecc:nextjs-turbopack`, `ecc:frontend-patterns`, and current docs through `ecc:documentation-lookup` |

## 9. AI-generated images

**Image tool: not chosen yet.** Sculta (section 10) makes 3D models, not pictures. When an image tool is chosen, record here its name, how to run it, output sizes, cost per image, usage rights and where its key is stored. Keys go in environment variables, never in this file or in code. Until then, use clearly marked placeholders.

| Use generated images for | Never use them for |
|---|---|
| Home hero still or 3D fallback | Practice or mock screens |
| One artwork per exam | Fake people, customers, reviews or logos |
| Onboarding and large empty states | Salesforce logos, mascots, badges or certificates |
| Textures and backgrounds for 3D | Screenshots of our product: use real ones |
| Social sharing images | Diagrams or text that must be correct: build those in code |

**How to make them**

1. Write one style prompt from `DESIGN.md` (palette, light, material, camera, mood). Reuse it for every image so they look like one set.
2. Leave calm space where the headline goes. Never put words inside the image.
3. Show 2–3 options and let the user choose before making the full set. Ask before any paid generation.
4. Check each image at full size for bent shapes, stray text and lookalike logos.
5. Store originals in `assets/source/` and web versions in `public/images/<section>/`. Record the prompt, tool and date in `assets/source/README.md`.
6. Serve through `next/image` as AVIF or WebP with fixed dimensions. Keep the hero under about 200 KB and other images under about 100 KB. Use real alt text, or empty alt text if decorative.

**Skills:** `unslop:unslop` judges where an image is justified. Meng To `3d/project-depth-mapped-layers` gives a still some depth, and `3d/relight-painted-surfaces` lights it from the pointer; both need extra depth or surface maps. `ecc:fal-ai-media` is only a fallback if the user's tool falls through, because it needs its own paid account.

## 10. 3D

**Where:** the home hero, plus at most one small moment such as the ready badge. Never on practice, mock or reading pages.

**Idea to test first:** an object that shows the product's promise, such as scattered pieces settling into a complete form as the learner becomes ready. The object should come from the approved design plan. Avoid generic floating blobs, globes and particle fields.

| Step | Skill |
|---|---|
| Scene in React | `threejs-react-three-fiber`, `threejs-fundamentals` |
| Make the model | Sculta (below) |
| Shape and surface | `threejs-geometry`, `threejs-materials`, `threejs-textures` |
| Light and mood | `threejs-lighting`; `threejs-postprocessing` only if it is worth the cost |
| Pointer and movement | `threejs-interaction`, `threejs-animation` |
| Scroll camera, if used | `gsap-scrolltrigger`; Meng To `3d/scroll-3d-scene-tour` |
| Custom effect | `threejs-shaders` |
| Loading and shrinking models | `threejs-loaders`, `threejs-asset-pipeline` |
| Final speed pass | `threejs-performance` |

**Sculta: our 3D model maker**

Sculta 0.4.7 (npm package `sculta-3d`) builds 3D models from short scripts, without Blender. It is connected to Claude Code for this project as the `sculta` MCP server, and also runs as the `sculta` command. It is free and needs no key.

- **Good for:** clean, hard-edged objects such as badges, blocks, frames, gears and 3D lettering. Use it for the hero object and the ready badge.
- **Not for:** photos, people, organic shapes, or image textures. It sets only plain colour, metal, roughness, glass and glow; add richer surfaces and light in Three.js.
- **MCP tools:** `eval` builds, `inspect` checks, `tx` undoes, `export` saves. Keep strict mode on.
- **Moving pieces:** give each piece its own name and export with `scene: true`, or only the last piece is saved.
- **Files:** scripts in `assets/source/3d/`, finished `.glb` files in `public/models/`. Make a preview PNG and get the user's OK before using a model on the site. The MCP server can write only inside this project folder.
- **Then:** shrink the `.glb` with `threejs-asset-pipeline` and load it with React Three Fiber.
- **Full guide:** run `sculta spec`, or read `SKILL.md` inside the installed `sculta-3d` package.
- **Licence:** GPL-3.0. Use it only as a tool on our computer. Don't add `sculta-3d` to the website's own code, because that could bring GPL duties for our code.
- **Updates:** version 0.4.7 was reviewed before install. Review a newer version before updating; the project is very new.

ThreeUI (`@designcodeio/threeui`) offers ready-made 3D components. It is not installed. Consider it once the project exists, and only if it saves building the hero from scratch.

**Rules**

- Show a still image first. Load the 3D after the headline and button are usable.
- Keep the still on weak devices, with data saver or reduced motion on, and if WebGL fails.
- Compress models and textures. Aim for under 1 MB in total.
- Cap pixel density at 2, and stop drawing when the scene is off-screen or the tab is hidden.
- Nothing essential exists only in 3D.

## 11. Checks before calling a screen done

1. `impeccable critique`, then `impeccable audit`.
2. `unslop:unslop` for anything that looks generic. It proposes a direction and waits for approval.
3. `fix-layout-shift`, `break-ui`, `interrupt-ui` and `mobile-native`.
4. Ask the user to type `/review-animations` if the screen has motion.
5. View it in a real browser at 375, 768 and 1440 px, with keyboard only and with reduced motion on.
6. `ecc:e2e-testing` for the main path: question 1 → check → results → sign-in → mock → payment.
7. `ecc:security-review` for sign-in, payment, scoring or stored learner data.
8. `code-review:code-review` once there is a pull request, and `superpowers:verification-before-completion` before saying it works.

## 12. Skill reference

Names are written as Claude Code lists them. Load a skill when its job comes up, not all at once.

| Skill | Use it for | Don't use it for |
|---|---|---|
| `hallmark:hallmark` | The overall look; new pages. `redesign <path>` and `audit <path>` also exist | Small edits to an approved page |
| `impeccable` | One command per job: `shape`, `critique`, `audit`, `polish`, `typeset`, `layout`, `harden`, `onboard`, `adapt`, `optimize`, `clarify`, `delight` | Replacing the locked look |
| `unslop:unslop` | Removing a generic AI look | The first design |
| `ui-ux-pro-max` | Looking up palettes, font pairs, chart types and UX rules during planning | Writing a second design system beside `DESIGN.md` |
| `21st:21st-ui-reference`, `-explore`, `-build`, `-review` | Seeing how others solve a component, then adapting it | `21st-registry` and `21st-design-sync` can publish our work: ask first |
| `hairline-create`, `hairline-adopt` | Interactive line figures; turning our SVG into one | Photo-like images |
| `mengto-library` | 301 recipes. Search the catalogue, then open only the one needed. Names in this file such as `3d/…` are entries inside it, not separate skills | Copying a whole page style |
| `astryx:astryx` | Only if the user wants Meta's component system for the whole app | Mixing with Base UI |
| **Emil Kowalski set** | | |
| `animate`, `choreograph`, `gestures` | Building one animation; several together; drag and swipe | The home scroll story (GSAP) |
| `emil-design-eng`, `apple-design` | Fine detail of controls; natural movement | Page layout |
| `find-animation-opportunities`, `improve-animations` | Finding missing motion; planning fixes across the app | Early builds |
| `remove-animations`, `animation-performance` | Cutting needless motion; fixing stutter | |
| `animation-vocabulary` | Naming an effect the user describes | |
| `/review-animations`, `/prototype`, `/pick-ui-library` | Motion review; comparing versions; choosing a library. **The user has to type these** | |
| **Motion** | | |
| `ecc:motion-foundations`, `-patterns`, `-advanced` | Motion in React: shared timings first, then patterns | Home scroll sequences |
| **GSAP** | | |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react` | The home scroll story | App screens |
| `gsap-plugins`, `gsap-utils`, `gsap-performance` | Special effects, helpers, smoothness | |
| **Three.js set** | See section 10 | |

**Installed but not for this site:** `animate-expo` and `write-swift` (phone apps), `gsap-frameworks` (Vue and Svelte), `ask-sonner` (we use Base UI Toast), `codixel` (pixel art), `visual-qa` (written for another project), and the social and advertising plugins (marketing after launch).

**Setup still needed**

- 21st.dev: the user signs in through `/mcp`. The free plan allows 2 component retrievals a day.
- Supabase, and Stripe if chosen: sign in when that work starts.
- AI image tool: not chosen yet. Sculta covers 3D models only.
