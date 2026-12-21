// End-to-end checks for the exam page (screen 2): fold, saved states without layout shift, no-JS form post,
// phone bar, answer leaks, JSON-LD, cart and axe.
// Not part of `npm test`: it needs a running site and Playwright, which the project does not install.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/exam-page.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const SLUG = "b2c-commerce-developer";
const URL = `${process.env.BASE_URL ?? "http://localhost:3000"}/exams/${SLUG}`;
const KEY = `rl:exam:${SLUG}`;
const CHECK_KEY = `rl:check:${SLUG}`;
const PLAN_KEY = `rl:plan:${SLUG}`;
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 740 };

const RESULT = {
  correct: true,
  dontKnow: false,
  correctOptionIds: ["o2"],
  verdict: "Correct.",
  reasons: { o1: "a", o2: "b", o3: "c", o4: "d" },
  source: { title: "Cartridge path settings", url: "#", checkedAt: "12 Dec 2026" },
  guide: { title: "Cartridge paths", href: "#" },
};
const DAY = 86400000;
const NOW = Date.now();
const iso = (time) => new Date(time).toISOString();
const localDate = (time) => {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const ORDER = Array.from({ length: 10 }, (_, i) => `q${i + 1}`);
/** The check's local mirror (screen 4 writes it): `n` answers, the first six right. */
const checkSession = (n, extra = {}, at = NOW - 2 * DAY) => ({
  id: "sess-1",
  exam: SLUG,
  version: "A",
  order: ORDER,
  startedAt: iso(at),
  answers: Object.fromEntries(ORDER.slice(0, n).map((id, i) => [id, { selected: ["a"], dontKnow: false, correct: i < 6, at: iso(at + i * 60000) }])),
  status: n === 10 ? "finished" : "in_progress",
  ...extra,
});
const FINISHED = checkSession(10, { topSection: "Application development" });
/** Each state is what this device has saved, by storage key. */
const STATES = {
  none: {},
  q1: { [KEY]: { q1: { selected: ["o2"], dontKnow: false, result: RESULT } } },
  "check-progress": { [CHECK_KEY]: checkSession(3) },
  "check-finished": { [CHECK_KEY]: FINISHED },
  plan: { [CHECK_KEY]: FINISHED, [PLAN_KEY]: { examDate: localDate(NOW + 34 * DAY), saved: false, createdAt: iso(NOW - DAY) } },
};
const BANNER_TEXT = {
  "check-progress": /You’re on question 4 of 10\.\s+Started 2 days ago on this device\./,
  "check-finished": /Your check: 6 of 10\.\s+Application development is costing you the most\./,
  plan: /Your plan is ready to save\.\s+Exam on .+ · 34 days to go\./,
};

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** Opens the page with `stored` already saved on this device, and starts counting layout shifts before any paint. */
async function open({ viewport = DESKTOP, stored = {}, javaScriptEnabled = true, url = URL } = {}) {
  const context = await browser.newContext({ viewport, javaScriptEnabled, isMobile: viewport.width < 768, hasTouch: viewport.width < 768 });
  const page = await context.newPage();
  await page.addInitScript(
    (saved) => {
      // Only on the first load: a reload must see what the page itself left in storage.
      if (!sessionStorage.getItem("e2e-seeded")) {
        for (const [key, value] of Object.entries(saved)) localStorage.setItem(key, JSON.stringify(value));
        sessionStorage.setItem("e2e-seeded", "1");
      }
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    },
    stored,
  );
  await page.goto(url, { waitUntil: "networkidle" });
  if (javaScriptEnabled) await page.waitForTimeout(800);
  return { context, page };
}

const top = (page, selector) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().toJSON());

test("question 1 is above the fold: the card at 1440 × 900, option A at 375 × 740", async () => {
  const desktop = await open();
  assert.ok((await top(desktop.page, ".qc-card")).top < DESKTOP.height - 200);
  await desktop.context.close();

  const phone = await open({ viewport: PHONE });
  const optionA = await top(phone.page, ".qc-card [data-option-id]");
  const actions = await top(phone.page, ".qc-actions");
  assert.ok(optionA.bottom <= actions.top, `option A ends at ${optionA.bottom}, the sticky row starts at ${actions.top}`);
  await phone.context.close();
});

for (const [name, stored] of Object.entries(STATES)) {
  test(`saved state "${name}": right banner at first paint and no layout shift`, async () => {
    const { context, page } = await open({ stored });
    // Question 1's own state is React's business: only the banner needs deciding before paint.
    assert.equal(await page.locator(".exam").getAttribute("data-rl-state"), name === "q1" ? "none" : name);
    const banner = page.getByRole("region", { name: "Your saved progress" });
    assert.equal(await banner.isVisible(), name in BANNER_TEXT);
    if (name in BANNER_TEXT) assert.match(await banner.innerText(), BANNER_TEXT[name]);
    if (name === "q1") await page.locator(".qc-verdict").waitFor();
    assert.equal(await page.evaluate(() => window.__cls), 0);
    await context.close();
  });
}

test("the banner follows saved state without a reload (client navigation runs no inline scripts)", async () => {
  const { context, page } = await open();
  const banner = page.getByRole("region", { name: "Your saved progress" });
  assert.equal(await banner.isVisible(), false);
  await page.evaluate(
    ([key, value]) => {
      localStorage.setItem(key, value);
      window.dispatchEvent(new StorageEvent("storage", { key }));
    },
    [CHECK_KEY, JSON.stringify(STATES["check-progress"][CHECK_KEY])],
  );
  assert.match(await banner.innerText(), BANNER_TEXT["check-progress"]);
  await context.close();
});

test("answering saves to this device; a reload opens it checked, and Answer again resets it", async () => {
  const { context, page } = await open();
  await page.locator('.qc-card [data-option-id="o2"]').click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.locator(".qc-verdict").waitFor();
  assert.ok(await page.getByRole("button", { name: "Take the 10-question check →" }).isVisible());
  assert.ok(await page.getByText("10 questions · every section · no timer · no account").isVisible());
  const saved = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), KEY));
  assert.deepEqual(saved.q1.selected, ["o2"]);

  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".qc-verdict").waitFor();
  await page.getByRole("button", { name: "Answer again" }).click();
  assert.equal(await page.locator(".qc-verdict").count(), 0);
  assert.equal(JSON.parse(await page.evaluate((key) => localStorage.getItem(key), KEY)).q1, undefined);
  await context.close();
});

test("the next button follows a finished check: See my result", async () => {
  const { context, page } = await open({ stored: STATES["check-finished"] });
  await page.locator('.qc-card [data-option-id="o1"]').click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.locator(".qc-verdict").waitFor();
  assert.ok(await page.locator(".qc-panel").getByRole("button", { name: "See my result" }).isVisible());
  await context.close();
});

test("without JavaScript, the form post shows the explanation", async () => {
  const { context, page } = await open({ javaScriptEnabled: false });
  await page.locator(".exam-nojs-option").nth(1).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.waitForURL(/\/question-1\/o2/);
  assert.match(await page.locator(".qc-verdict").innerText(), /Correct/);
  assert.equal(await page.locator('meta[name="robots"]').getAttribute("content"), "noindex");
  await context.close();
});

test("the phone bar appears after question 1 and hides at the footer", async () => {
  const { context, page } = await open({ viewport: PHONE });
  const dock = page.locator(".exam-dock");
  assert.equal(await dock.getAttribute("data-shown"), null);
  await page.locator("#facts").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.equal(await dock.getAttribute("data-shown"), "true");
  assert.match(await dock.innerText(), /Take the 10-question check/);
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.equal(await dock.getAttribute("data-shown"), null);
  await context.close();
});

test("no answer data in the page before checking", async () => {
  const html = await (await fetch(URL)).text();
  for (const leak of ["correctOptionIds", '"reasons"', '"verdict"', "Set per site under", "Easy to mix up"]) {
    assert.ok(!html.includes(leak), `page HTML contains ${leak}`);
  }
});

test("JSON-LD is BreadcrumbList and FAQPage only, with the FAQ text on screen", async () => {
  const { context, page } = await open();
  const blocks = await page.locator('script[type="application/ld+json"]').allInnerTexts();
  const data = blocks.flatMap((text) => JSON.parse(text));
  assert.deepEqual(data.map((item) => item["@type"]).toSorted(), ["BreadcrumbList", "FAQPage"]);
  const faq = data.find((item) => item["@type"] === "FAQPage");
  const onScreen = await page.locator(".exam-faq-trigger").allInnerTexts();
  assert.deepEqual(faq.mainEntity.map((q) => q.name), onScreen.map((text) => text.trim()));
  assert.equal(await page.locator("h1").count(), 1);
  // The origin is NEXT_PUBLIC_SITE_URL; the path never carries parameters.
  const canonical = new globalThis.URL(await page.locator('link[rel="canonical"]').getAttribute("href"));
  assert.equal(canonical.pathname + canonical.search, `/exams/${SLUG}`);
  await context.close();
});

test("Add to cart uses the shared cart and opens it from View cart", async () => {
  const { context, page } = await open();
  const button = page.locator(".exam-cart-btn");
  await button.click();
  assert.equal(await button.getAttribute("data-in"), "true");
  assert.match(await page.evaluate(() => localStorage.getItem("readyline:cart")), new RegExp(SLUG));
  await button.click();
  await page.locator("dialog[open]").waitFor();
  await context.close();
});

// ---------- Screen 5: continue your check ----------

const banner = (page) => page.getByRole("region", { name: "Your saved progress" });

test("Continue goes to the next unanswered question; the other buttons go where they say", async () => {
  const { context, page } = await open({ stored: STATES["check-progress"] });
  assert.equal(await banner(page).getByRole("link", { name: "Continue", exact: true }).getAttribute("href"), `/exams/${SLUG}/check?q=4`);
  await context.close();

  const finished = await open({ stored: STATES["check-finished"] });
  const links = Object.fromEntries(
    await banner(finished.page).getByRole("link").evaluateAll((els) => els.filter((el) => el.checkVisibility()).map((el) => [el.textContent.trim(), el.getAttribute("href")])),
  );
  assert.deepEqual(links, {
    "Retake with new questions": `/exams/${SLUG}/check?retake=1`,
    "Build my plan": `/exams/${SLUG}/plan`,
    "See my result →": `/exams/${SLUG}/check/result`,
  });
  await finished.context.close();
});

test("start over: the first press asks, 4 s of nothing reverts it, a second press clears and opens a fresh check", async () => {
  const { context, page } = await open({ stored: STATES["check-progress"] });
  const button = banner(page).getByRole("button", { name: "Start over" });
  await button.click();
  const asking = banner(page).getByRole("button", { name: "Tap again to start over" });
  assert.ok(await asking.isVisible());
  assert.ok(await page.getByText("Press again within 4 seconds to start over.").count());
  await page.waitForTimeout(4300);
  assert.ok(await button.isVisible());
  assert.ok(await page.evaluate((key) => localStorage.getItem(key), CHECK_KEY));

  await button.click();
  const abandon = page.waitForRequest((request) => request.url().endsWith("/api/check/sess-1/abandon") && request.method() === "POST");
  await asking.click();
  await abandon;
  await page.waitForURL(`**/exams/${SLUG}/check`);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), CHECK_KEY), null);
  await context.close();
});

test("start over: Esc cancels the first press", async () => {
  const { context, page } = await open({ stored: STATES["check-progress"] });
  await banner(page).getByRole("button", { name: "Start over" }).click();
  await page.keyboard.press("Escape");
  assert.ok(await banner(page).getByRole("button", { name: "Start over" }).isVisible());
  await context.close();
});

test("× hides the banner for this visit only, and moves focus to question 1", async () => {
  const { context, page } = await open({ stored: STATES["check-progress"] });
  await page.getByRole("button", { name: "Hide saved progress for this visit" }).click();
  await page.waitForTimeout(500);
  assert.equal(await banner(page).isVisible(), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), "question-1-title");
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await banner(page).isVisible(), false, "still hidden after a reload in the same tab");

  const nextVisit = await context.newPage();
  await nextVisit.goto(URL, { waitUntil: "networkidle" });
  assert.ok(await banner(nextVisit).isVisible(), "back in a new tab");
  await context.close();
});

test("progress older than 30 days is cleared quietly", async () => {
  const { context, page } = await open({ stored: { [CHECK_KEY]: checkSession(3, {}, NOW - 31 * DAY) } });
  assert.equal(await page.locator(".exam").getAttribute("data-rl-state"), "none");
  assert.equal(await banner(page).isVisible(), false);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), CHECK_KEY), null);
  await context.close();
});

test("each exam page shows only its own progress", async () => {
  const { context, page } = await open({ stored: STATES["check-progress"], url: URL.replace(SLUG, "agentforce-sales-consultant") });
  assert.equal(await page.locator(".exam").getAttribute("data-rl-state"), "none");
  assert.equal(await banner(page).isVisible(), false);
  await context.close();
});

test("the start time shows the exact date and time on hover, and on tap on a phone", async () => {
  const exact = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(
    new Date(STATES["check-progress"][CHECK_KEY].startedAt),
  );
  const desktop = await open({ stored: STATES["check-progress"] });
  await desktop.page.locator("time[data-rl-time]").hover();
  await desktop.page.getByText(exact).waitFor();
  await desktop.context.close();

  const phone = await open({ viewport: PHONE, stored: STATES["check-progress"] });
  await phone.page.locator("time[data-rl-time]").tap();
  await phone.page.getByText(exact).waitFor();
  await phone.context.close();
});

test("axe finds no serious problems", async () => {
  for (const [viewport, stored] of [[DESKTOP, {}], [PHONE, {}], ...["check-progress", "check-finished", "plan"].map((name) => [DESKTOP, STATES[name]])]) {
    const { context, page } = await open({ viewport, stored });
    await page.addScriptTag({ path: AXE });
    const { violations } = await page.evaluate(() => window.axe.run(document.querySelector(".exam")));
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    assert.deepEqual(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), []);
    await context.close();
  }
});
