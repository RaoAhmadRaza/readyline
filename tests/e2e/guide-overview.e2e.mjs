// End-to-end checks for the study guide overview. Needs a running site and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/guide-overview.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const B2C = "b2c-commerce-developer";
const GUIDE = `${BASE}/exams/${B2C}/guide`;

// A finished version A check: Application development 2 of 5 wrong, Data 1 of 3, Site 0 of 1, Setup 1 of 1.
const ORDER = ["0105", "0336", "0217", "0318", "0021", "0324", "0230", "0331", "0241", "0342"].map((n) => `chk_b2c_${n}`);
const WRONG = new Set(["chk_b2c_0336", "chk_b2c_0318", "chk_b2c_0217", "chk_b2c_0021"]);
const FINISHED = {
  id: `chk_${B2C}_A_00000000-0000-4000-8000-000000000000`,
  exam: B2C,
  version: "A",
  guestId: "g",
  order: ORDER,
  current: 9,
  answers: Object.fromEntries(
    ORDER.map((id) => [id, { selected: ["a"], dontKnow: false, correct: !WRONG.has(id), result: {}, timeMs: 1000, at: "2026-12-20T10:00:00.000Z" }]),
  ),
  status: "finished",
};

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** A context that counts layout shift from the first byte and, if asked, already holds a finished check. */
async function newContext({ withResult = false, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 940 }, ...options });
  context.setDefaultTimeout(20_000);
  await context.addInitScript(
    ([session, exam]) => {
      if (session) localStorage.setItem(`rl:check:${exam}`, JSON.stringify(session));
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    },
    [withResult ? FINISHED : null, B2C],
  );
  return context;
}

async function open(context, url = GUIDE) {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(500);
  return page;
}

const card = (page, slug) => page.locator(`[data-g-card="${slug}"]`);
// The layout's JetBrains Mono can swap in after first paint and widen mono text by a pixel or two (measured
// 0.00097 at most, horizontal only). Everything this page itself changes must add nothing on top.
const MAX_CLS = 0.002;

const riskTags = (page) => page.$$eval(".guide-risk", (tags) => tags.map((tag) => (tag.checkVisibility() ? tag.querySelector('[data-g="risk"]').textContent.trim() : "")));

test("first visit: the 'Take the check' strip, no at-risk tags, no layout shift", async () => {
  const context = await newContext();
  const page = await open(context);
  await assert.doesNotReject(page.getByRole("link", { name: "Take the check" }).waitFor());
  assert.equal(await page.getByText("From your check").isVisible(), false);
  assert.deepEqual(await riskTags(page), ["", "", "", ""]);
  assert.equal(await page.locator(".guide-start:visible").count(), 0);
  assert.equal(await page.getByRole("link", { name: "Take the check" }).getAttribute("href"), `/exams/${B2C}/check`);
  assert.equal(await page.locator(".guide-meta").textContent(), "4 sections · 15 topics · last checked 12 Dec 2026");
  assert.ok((await page.evaluate(() => window.__cls)) < MAX_CLS);
  await context.close();
});

test("finished check: the strip, ≈13 / ≈5 / 0 / ≈7 and 'Start here', with no layout shift", async () => {
  const context = await newContext({ withResult: true });
  const page = await open(context);
  const strip = page.locator('.guide-strip[data-variant="result"]');
  assert.equal(await strip.isVisible(), true);
  assert.equal(
    (await strip.locator("p").textContent()).replace(/\s+/g, " "),
    "From your check: start with Application development (≈ 13 marks at risk).",
  );
  assert.equal(await page.getByRole("link", { name: "Take the check" }).isVisible(), false);
  assert.equal(await strip.getByRole("link", { name: "Open it" }).getAttribute("href"), `/exams/${B2C}/guide/application-development`);
  assert.deepEqual(await riskTags(page), ["≈ 13 at risk", "≈ 5 at risk", "0 at risk", "≈ 7 at risk"]);
  assert.equal(await card(page, "application-development").locator(".guide-start").isVisible(), true);
  assert.equal(await page.locator(".guide-start:visible").count(), 1);
  assert.ok((await page.evaluate(() => window.__cls)) < MAX_CLS);
  // The card's description carries the tag for screen readers.
  const described = await page
    .getByRole("link", { name: "Application development", exact: true })
    .evaluate((link) => link.getAttribute("aria-describedby").split(" ").map((id) => document.getElementById(id).textContent.trim()).join(", "));
  assert.equal(described, "53% of the exam, about 32 questions, about 13 marks at risk, start here");
  await context.close();
});

test("a client-side visit shows the same result (inline scripts don't run there)", async () => {
  const context = await newContext({ withResult: true });
  const page = await open(context, `${BASE}/exams`);
  await page.evaluate((url) => window.next.router.push(url), `/exams/${B2C}/guide`);
  await page.locator(".guide-grid").waitFor();
  await page.waitForTimeout(300);
  assert.deepEqual(await riskTags(page), ["≈ 13 at risk", "≈ 5 at risk", "0 at risk", "≈ 7 at risk"]);
  assert.equal(await page.getByText("From your check").isVisible(), true);
  await context.close();
});

test("the card body opens its section; a topic opens its anchor", async () => {
  const context = await newContext();
  let page = await open(context);
  // A real click on the summary text: the name link's overlay takes it, which is the point.
  await card(page, "setup").locator(".guide-summary").scrollIntoViewIfNeeded();
  const summary = await card(page, "setup").locator(".guide-summary").boundingBox();
  await page.mouse.click(summary.x + 20, summary.y + summary.height / 2);
  await page.waitForURL(`${GUIDE}/setup`);
  page = await open(context);
  await page.getByRole("link", { name: "Cartridge paths" }).click();
  await page.waitForURL(`${GUIDE}/setup#cartridge-paths`);
  await context.close();
});

test("'+ 6 more' opens and closes the rest of the topics in place", async () => {
  const context = await newContext();
  const page = await open(context);
  const app = card(page, "application-development");
  const toggle = app.getByRole("button", { name: "+ 6 more" });
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.equal(await app.getByRole("link", { name: "OCAPI and SCAPI" }).isVisible(), false);
  await toggle.click();
  const fewer = app.getByRole("button", { name: "Show fewer" });
  assert.equal(await fewer.getAttribute("aria-expanded"), "true");
  await app.getByRole("link", { name: "OCAPI and SCAPI" }).waitFor();
  assert.equal(await app.locator(".guide-topic:visible").count(), 11);
  assert.equal(await page.locator(`#${await fewer.getAttribute("aria-controls")}`).count(), 1);
  await fewer.click();
  await app.getByRole("button", { name: "+ 6 more" }).waitFor();
  await page.waitForTimeout(300);
  assert.equal(await app.getByRole("link", { name: "OCAPI and SCAPI" }).isVisible(), false);
  await context.close();
});

test("keyboard: section link, then its topics, then the toggle; the ring goes round the card", async () => {
  const context = await newContext();
  const page = await open(context);
  await page.getByRole("link", { name: "Take the check" }).focus();
  const order = [];
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => document.activeElement.textContent.replace("→", "").trim()));
    if (i === 0) {
      const outline = await card(page, "application-development").evaluate((el) => getComputedStyle(el).outlineStyle);
      assert.equal(outline, "solid");
    }
  }
  assert.deepEqual(order, [
    "Application development",
    "Controllers and routes",
    "ISML templates",
    "Models and decorators",
    "Hooks and extension points",
    "Custom objects",
    "+ 6 more",
  ]);
  await context.close();
});

test("the Sales guide: coming-soon cards that are not links, and kept out of search", async () => {
  const context = await newContext();
  const page = await open(context, `${BASE}/exams/agentforce-sales-consultant/guide`);
  assert.equal(await page.locator(".guide-card").count(), 5);
  assert.equal(await page.locator('.guide-card[data-status="coming-soon"]').count(), 5);
  assert.equal(await page.locator(".guide-card a").count(), 0);
  assert.equal(await page.getByText("Coming soon").count(), 5);
  assert.equal(await page.locator('meta[name="robots"]').getAttribute("content"), "noindex");
  await context.close();
});

test("open to everyone: no email field, no sign-up prompt, indexable", async () => {
  const context = await newContext();
  const page = await open(context);
  assert.equal(await page.locator('input[type="email"], input[name*="email" i], form').count(), 0);
  assert.equal(await page.locator("main").getByText(/sign up|sign in|log in/i).count(), 0);
  assert.equal(await page.locator('meta[name="robots"]').count(), 0);
  assert.equal(await page.title(), "B2C Commerce Developer study guide: every exam section, free | Readyline");
  assert.match(await page.locator('link[rel="canonical"]').getAttribute("href"), new RegExp(`/exams/${B2C}/guide$`));
  assert.equal(await page.locator("h1").count(), 1);
  assert.deepEqual(await page.locator("main h2").allTextContents(), [
    "Application development",
    "Data management using Business Manager",
    "Work with a B2C site",
    "Setup",
    "How to use the guide",
  ]);
  await context.close();
});

test("breadcrumb: nav landmark and a valid BreadcrumbList", async () => {
  const context = await newContext();
  const page = await open(context);
  const nav = page.getByRole("navigation", { name: "Breadcrumb" });
  assert.equal(await nav.locator('[aria-current="page"]').textContent(), "Study guide");
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  assert.equal(data["@context"], "https://schema.org");
  assert.equal(data["@type"], "BreadcrumbList");
  assert.deepEqual(
    data.itemListElement.map(({ "@type": type, position, name, item }) => [type, position, name, new URL(item).pathname]),
    [
      ["ListItem", 1, "Exams", "/exams"],
      ["ListItem", 2, "B2C Commerce Developer", `/exams/${B2C}`],
      ["ListItem", 3, "Study guide", `/exams/${B2C}/guide`],
    ],
  );
  await context.close();
});

test("phone: one column, the strip's button full width, tap targets at least 44 px", async () => {
  const context = await newContext({ withResult: true, viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  const page = await open(context);
  const strip = await page.locator('.guide-strip[data-variant="result"]').boundingBox();
  const button = await page.getByRole("link", { name: "Open it" }).boundingBox();
  assert.ok(Math.abs(button.width - (strip.width - 40)) < 2, `button ${button.width}, strip ${strip.width}`);
  const cards = await page.locator(".guide-card").evaluateAll((all) => all.map((el) => el.getBoundingClientRect().left));
  assert.ok(cards.every((left) => left === cards[0]));
  const small = await page
    .locator(".guide-card .guide-topic:visible, .guide-toggle, .guide-pill:visible")
    .evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().height < 44).map((el) => el.textContent));
  assert.deepEqual(small, []);
  assert.ok((await page.evaluate(() => window.__cls)) < MAX_CLS);
  await context.close();
});

test("axe: no serious or critical violations, first visit, with a result, and with sections coming soon", async () => {
  for (const [withResult, url] of [[false], [true], [false, `${BASE}/exams/agentforce-sales-consultant/guide`]]) {
    const context = await newContext({ withResult });
    const page = await open(context);
    if (url) {
      await page.goto(url, { waitUntil: "load" });
      await page.getByText("Coming soon").first().waitFor();
    }
    await page.addScriptTag({ path: AXE });
    const { violations } = await page.evaluate(() => window.axe.run(document.querySelector(".guide-page")));
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
    assert.deepEqual(serious, [], `withResult ${withResult}`);
    await context.close();
  }
});
