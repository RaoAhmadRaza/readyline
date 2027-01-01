// End-to-end checks for an exam that isn't open yet: its free parts work, and it can't be bought or planned anywhere.
// Needs a running dev site (the sign-in links exist only there) and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/exam-open.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const B2C = "b2c-commerce-developer";
const SALES = "agentforce-sales-consultant";
const NAME = "Agentforce Sales Consultant";
const PAGE = `${BASE}/exams/${SALES}`;
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 740 };
const ANSWERS = { examDate: null, minutesByWeekday: { mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 }, timeZone: "UTC" };
const SCRIPT_ERROR = /Encountered a script tag/;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open({ viewport = DESKTOP, storage = {}, isLoggedIn = false, next } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  context.setDefaultTimeout(20_000);
  await context.addInitScript((items) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [key, value] of Object.entries(items)) localStorage.setItem(key, JSON.stringify(value));
    sessionStorage.setItem("seeded", "1");
  }, storage);
  const page = await context.newPage();
  const logged = [];
  page.on("console", (message) => message.type() === "error" && logged.push(message.text()));
  page.on("pageerror", (error) => logged.push(String(error)));
  if (isLoggedIn) {
    const data = { email: `open-${randomUUID()}@example.com`, intent: "log-in", ...(next && { next }) };
    await context.request.get((await (await context.request.post(`${BASE}/api/auth/email-link`, { data })).json()).devLink, { maxRedirects: 0 });
  }
  return { context, page, logged };
}

test("question 1 is answered and explained, with and without JavaScript", async () => {
  const { context, page } = await open();
  await page.goto(`${PAGE}#q1`, { waitUntil: "networkidle" });
  await page.getByText("Map today's call-logging steps with the reps").first().click();
  await page.getByRole("button", { name: /^Check/ }).first().click();
  await page.locator(".qc-verdict").waitFor();
  assert.match(await page.locator(".qc-verdict").innerText(), /Correct/);
  await page.getByText("Seeing how reps log calls today shows which steps to remove.").waitFor();
  await context.close();
  for (const choice of ["s1", "s3", "dont-know"]) assert.equal((await fetch(`${PAGE}/question-1/${choice}`)).status, 200, choice);
});

for (const [label, viewport] of [["desktop", DESKTOP], ["phone", PHONE]]) {
  test(`the landing page says coming soon in place of both buttons (${label})`, async () => {
    const { context, page } = await open({ viewport, storage: { "readyline:cart": [SALES] } });
    await page.goto(BASE, { waitUntil: "networkidle" });
    const card = page.locator(`article[aria-labelledby="guide-${SALES}"]`);
    await card.getByText("Coming soon", { exact: true }).waitFor({ state: "attached" });
    assert.equal(await card.getByRole("button", { name: /cart/i, includeHidden: true }).count(), 0);
    assert.equal(await page.locator(`article[aria-labelledby="guide-${B2C}"] .shop-add`).count(), 1);
    assert.match(await page.locator("[data-cart-button]").first().getAttribute("aria-label"), /0 items/, "a saved cart drops it");
    await page.locator(".tile-name", { hasText: NAME }).first().click({ force: true });
    await page.locator(".final-soon").waitFor({ state: "attached" });
    assert.equal(await page.locator("button.final-buy").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await context.close();
  });
}

test("the exam page: no cart button, no plan, and the check and its answers stay", async () => {
  const { context, page } = await open();
  await page.goto(PAGE, { waitUntil: "networkidle" });
  assert.match(await page.locator("#price").innerText(), /Coming soon/);
  assert.equal(await page.locator("#price button").count(), 0);
  assert.match(await page.locator("#check").innerText(), /Coming soon for this exam\./);
  assert.equal(await page.getByRole("link", { name: "Build my plan", includeHidden: true }).count(), 0);
  await context.close();
});

test("the whole check, then a complete result that says the plan is coming soon", async () => {
  const { context, page } = await open();
  await page.goto(`${PAGE}/check`, { waitUntil: "networkidle" });
  for (let n = 1; n <= 10; n++) {
    await page.getByRole("button", { name: /I don.t know/ }).first().click();
    await page.locator(".qc-verdict").waitFor();
    await page.getByRole("button", { name: n === 10 ? /result/i : /next/i }).first().click();
    if (n < 10) await page.locator(".qc-verdict").waitFor({ state: "detached" });
  }
  await page.waitForURL("**/check/result**");
  await page.getByText("The study plan and practice for this exam are coming soon.").waitFor();
  assert.equal(await page.getByText("Build my study plan").count(), 0);
  assert.equal(await page.locator(".result-list").count(), 1);
  await page.getByRole("link", { name: "Review my 10 answers" }).click();
  await page.locator("#q-10").waitFor();
  await context.close();
});

test("no new plan: not on the plan page, not in the first set-up, and the server refuses", async () => {
  const guest = await open();
  await guest.page.goto(`${PAGE}/plan`);
  await guest.page.getByText(`The study plan and practice for ${NAME} aren't ready yet.`).waitFor();
  assert.equal(await guest.page.locator("form").count(), 0);
  await guest.page.goto(`${PAGE}/plan/preview`);
  await guest.page.waitForURL(`${PAGE}/plan`);
  assert.equal((await guest.context.request.post(`${BASE}/api/plan`, { data: { exam: SALES, ...ANSWERS } })).status(), 404);
  assert.equal((await guest.context.request.post(`${BASE}/api/plan`, { data: { exam: B2C, ...ANSWERS } })).status(), 200);
  await guest.context.close();

  const { context, page } = await open({ isLoggedIn: true });
  await page.goto(`${BASE}/start?exam=${SALES}`);
  await page.getByText(`The plan and practice for ${NAME} are coming soon.`).waitFor();
  assert.deepEqual(await page.locator('input[name="exam"]').evaluateAll((radios) => radios.map(({ value }) => value)), [B2C]);
  assert.equal((await context.request.post(`${BASE}/api/start`, { data: { exam: SALES, ...ANSWERS } })).status(), 404);
  // With the only open plan made, asking for the other exam must not lead round in a circle.
  assert.equal((await context.request.post(`${BASE}/api/start`, { data: { exam: B2C, ...ANSWERS } })).status(), 201);
  await page.goto(`${BASE}/start?exam=${SALES}`);
  await page.getByText(`The study plan and practice for ${NAME} aren't ready yet.`).waitFor();
  await page.getByRole("link", { name: "Go to home" }).click();
  await page.waitForURL(`${BASE}/home`);
  await context.close();
});

test("an owner sees their last day on the exam page, and nothing moves", async () => {
  const { context, page } = await open();
  await page.goto(`${BASE}/dev/sign-in?next=/home`);
  await page.goto(`${BASE}/exams/${B2C}`, { waitUntil: "networkidle" });
  const price = page.locator("#price");
  await price.getByText("You have access until 4 Jan 2028").waitFor();
  assert.equal(await price.getByRole("button").count(), 0);
  const placeOf = () => price.getByRole("link", { name: /Compare/ }).evaluate((link) => [link.offsetLeft, link.offsetTop]);
  const owned = await placeOf();
  assert.ok(await price.locator(".exam-cart-note").evaluate((note) => note.scrollHeight <= note.clientHeight + 1));
  await page.goto(`${BASE}/pricing`);
  await page.locator(".pricing-owned").waitFor();
  assert.match(await page.locator(".pricing-owned").innerText(), /^You have access until 4 Jan 2028/);
  await context.clearCookies();
  await page.goto(`${BASE}/exams/${B2C}`, { waitUntil: "networkidle" });
  await price.getByRole("button", { name: "Add to cart" }).waitFor();
  assert.deepEqual(await placeOf(), owned);
  await context.close();
});

test("going back to an exam page logs no script error, and the saved state is still there", async () => {
  const check = { id: "s", exam: B2C, version: "A", order: Array.from({ length: 10 }, (_, i) => `q${i + 1}`), startedAt: new Date().toISOString(), answers: {}, status: "in_progress" };
  check.answers = { q1: { selected: ["a"], dontKnow: false, correct: true, at: check.startedAt } };
  const { context, page, logged } = await open({ storage: { [`rl:check:${B2C}`]: check } });
  const state = () => page.locator(".exam:visible").getAttribute("data-rl-state");
  await page.goto(`${BASE}/exams`, { waitUntil: "networkidle" });
  await page.locator(`[data-exam="${B2C}"] .exams-cta`).click();
  await page.waitForURL(`${BASE}/exams/${B2C}`);
  assert.equal(await state(), "check-progress");
  await page.locator(".exam-crumbs a:visible").click();
  await page.waitForURL(`${BASE}/exams`);
  await page.goBack();
  await page.waitForURL(`${BASE}/exams/${B2C}`);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await state(), "check-progress");
  await page.locator(".exam-crumbs a").click();
  await page.waitForURL(`${BASE}/exams`);
  assert.deepEqual(logged.filter((text) => SCRIPT_ERROR.test(text)), []);
  assert.deepEqual(logged.filter((text) => /hydrat/i.test(text)), []);
  await context.close();
});
