// End-to-end checks for plan setup (screen 7): submit payload, validation focus, draft, update state, guard,
// server error, no-JS post, phone selects and sticky bar, shortcuts, axe.
// Not part of `npm test`: it needs a running site and Playwright, which the project does not install.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/plan-setup.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const SLUG = "b2c-commerce-developer";
const URL = `${process.env.BASE_URL ?? "http://localhost:3000"}/exams/${SLUG}/plan`;
const DESKTOP = { width: 1440, height: 1000 };
const PHONE = { width: 375, height: 740 };
const ZONE = "Asia/Karachi";
const DAY = 86400000;
const NOW = Date.now();
const iso = (time) => new Date(time).toISOString();
/** A date `days` from today in the test's time zone. */
const dateIn = (days) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(NOW + days * DAY);
const ORDER = Array.from({ length: 10 }, (_, i) => `q${i + 1}`);
const check = (n) => ({
  id: "sess-1",
  exam: SLUG,
  version: "A",
  order: ORDER,
  startedAt: iso(NOW - DAY),
  answers: Object.fromEntries(ORDER.slice(0, n).map((id, i) => [id, { selected: ["a"], dontKnow: false, correct: i < 6, at: iso(NOW - DAY + i * 1000) }])),
  status: n === 10 ? "finished" : "in_progress",
});
const WEEK = { mon: 45, tue: 45, wed: 30, thu: 45, fri: 30, sat: 60, sun: 15 };
const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(() => browser?.close());

/** A fresh page with `storage` seeded once (reloads keep what the page wrote). */
async function open({ storage = { [`rl:check:${SLUG}`]: check(10) }, viewport = DESKTOP, javaScriptEnabled = true, locale = "en-GB" } = {}) {
  const context = await browser.newContext({ viewport, javaScriptEnabled, locale, timezoneId: ZONE });
  await context.addInitScript((seed) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
    sessionStorage.setItem("seeded", "1");
  }, storage);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(URL, { waitUntil: "networkidle" });
  return { page, context, errors };
}

const group = (page, day) => page.getByRole("radiogroup", { name: DAY_NAMES[day], exact: true });
const radio = (page, day, minutes) =>
  group(page, day).getByRole("radio", { name: minutes === 120 ? "120 minutes or more" : `${minutes} minutes`, exact: true });
async function pickWeek(page, week) {
  for (const [day, minutes] of Object.entries(week)) {
    await radio(page, day, minutes).check();
  }
}

test("fill in and submit: the right payload, then the plan preview", async () => {
  const { page, context, errors } = await open();
  await page.getByLabel("When is your exam?").fill(dateIn(34));
  await page.getByLabel("When is your exam?").blur();
  assert.equal(await page.locator(".plan-days-left").textContent(), "34 days from today");
  await pickWeek(page, WEEK);
  assert.equal(await page.locator(".plan-total").textContent(), "≈ 4 h 30 min a week");
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith("/api/plan") && r.method() === "POST"),
    page.getByRole("button", { name: "Build my plan" }).click(),
  ]);
  const body = request.postDataJSON();
  assert.deepEqual(body, {
    exam: SLUG,
    checkSessionId: "sess-1",
    // Screen 8: the device's finished check, so the server can rank the plan.
    check: check(10),
    examDate: dateIn(34),
    minutesByWeekday: WEEK,
    timeZone: ZONE,
    today: dateIn(0),
  });
  await page.waitForURL(/\/plan\/preview\?plan=/);
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), `rl:plan:${SLUG}`);
  assert.equal(stored.savedToAccount, false);
  assert.equal(stored.examDate, dateIn(34));
  assert.ok(stored.planId && stored.planUrl.includes(stored.planId));
  assert.deepEqual(errors, []);
  await context.close();
});

test("an empty Thursday: its error, aria-invalid, and focus on Thursday's group, not its label", async () => {
  const { page, context } = await open();
  await page.getByLabel("When is your exam?").fill(dateIn(34));
  await pickWeek(page, Object.fromEntries(Object.entries(WEEK).filter(([day]) => day !== "thu")));
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.getByText("Choose a time for Thursday (0 is fine).").waitFor();
  assert.equal(await group(page, "thu").getAttribute("aria-invalid"), "true");
  const focused = await page.evaluate(() => [document.activeElement?.getAttribute("aria-label"), document.activeElement?.name]);
  assert.deepEqual(focused, ["0 minutes", "min-thu"]);
  assert.equal(await group(page, "thu").getAttribute("data-ring"), "true");
  // The error clears as soon as Thursday is answered.
  await radio(page, "thu", 15).check();
  assert.equal(await page.getByText("Choose a time for Thursday").count(), 0);
  await context.close();
});

test("all seven at 0: 'Choose at least one day to study.'", async () => {
  const { page, context } = await open();
  await page.getByLabel("When is your exam?").fill(dateIn(34));
  await pickWeek(page, { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 });
  assert.equal(await page.locator(".plan-total").textContent(), "≈ 0 min a week");
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.getByText("Choose at least one day to study.").waitFor();
  await context.close();
});

test("date validation runs on blur and submit, never while typing; 'No date yet' clears it", async () => {
  const { page, context } = await open();
  const field = page.getByLabel("When is your exam?");
  await field.fill(dateIn(0));
  assert.equal(await page.locator("#plan-date-error").count(), 0, "no error while the field has focus");
  await field.blur();
  assert.equal(await page.locator("#plan-date-error").textContent(), "Pick a date from tomorrow on.");
  await field.fill(dateIn(400));
  await field.blur();
  assert.match(await page.locator("#plan-date-error").textContent(), /within the next 12 months/);
  await field.fill(dateIn(3));
  assert.equal(await page.locator("#plan-date-error").count(), 0, "a valid date clears the error without a blur");
  assert.equal(await page.locator(".plan-reveal[data-open] #plan-close-note").count(), 1, "the close-date note");
  await page.getByLabel("No date yet").check();
  assert.equal(await field.isDisabled(), true);
  assert.equal(await field.inputValue(), "");
  await page.getByText("We'll plan for a target date and tell you which one.").waitFor();
  await context.close();
});

test("shortcuts: 'Same every weekday' waits for Monday, both announce", async () => {
  const { page, context } = await open();
  const same = page.getByRole("button", { name: "Same every weekday" });
  assert.equal(await same.getAttribute("aria-disabled"), "true");
  await same.hover();
  await page.getByText("Choose Monday first").waitFor();
  await radio(page, "mon", 60).check();
  await same.click();
  for (const day of ["tue", "wed", "thu", "fri"]) assert.equal(await radio(page, day, 60).isChecked(), true);
  await page.locator(".plan-sr[aria-live]", { hasText: "Copied Monday to Tuesday–Friday." }).waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Weekends off" }).click();
  assert.equal(await radio(page, "sat", 0).isChecked(), true);
  await page.locator(".plan-sr[aria-live]", { hasText: "Saturday and Sunday set to 0." }).waitFor({ state: "attached" });
  await context.close();
});

test("the draft survives a reload and a back navigation", async () => {
  const { page, context } = await open();
  await page.getByLabel("When is your exam?").fill(dateIn(20));
  await pickWeek(page, { mon: 90, sun: 0 });
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateIn(20));
  assert.equal(await radio(page, "mon", 90).isChecked(), true);
  await page.goto(URL.replace(/\/plan$/, ""), { waitUntil: "networkidle" });
  await page.goBack({ waitUntil: "networkidle" });
  assert.equal(await radio(page, "sun", 0).isChecked(), true);
  await context.close();
});

test("a plan already built: prefilled, and the button reads 'Update my plan'", async () => {
  const plan = { examDate: dateIn(40), noDate: false, minutes: WEEK, timeZone: ZONE, planId: "p1", planUrl: `/exams/${SLUG}/plan/preview?plan=p1`, checkSessionId: "sess-1", savedToAccount: false, saved: false, createdAt: iso(NOW) };
  const { page, context } = await open({ storage: { [`rl:check:${SLUG}`]: check(10), [`rl:plan:${SLUG}`]: plan } });
  await page.getByRole("button", { name: "Update my plan" }).waitFor();
  assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateIn(40));
  assert.equal(await radio(page, "sat", 60).isChecked(), true);
  await context.close();
});

test("the guard: no check, and a check still in progress", async () => {
  const none = await open({ storage: {} });
  await none.page.getByRole("heading", { name: "Your plan starts from the 10-question check" }).waitFor();
  assert.equal(await none.page.getByRole("link", { name: "Take the 10-question check" }).getAttribute("href"), `/exams/${SLUG}/check`);
  assert.equal(await none.page.locator("form.plan-card").count(), 0);
  await none.context.close();
  const partway = await open({ storage: { [`rl:check:${SLUG}`]: check(3) } });
  assert.equal(await partway.page.getByRole("link", { name: "Continue the check" }).getAttribute("href"), `/exams/${SLUG}/check?q=4`);
  await partway.context.close();
});

test("a server error keeps the answers and the button", async () => {
  const { page, context } = await open();
  await page.route("**/api/plan", (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.getByLabel("When is your exam?").fill(dateIn(34));
  await pickWeek(page, WEEK);
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.getByText("We couldn't build your plan. Try again.").waitFor();
  assert.equal(await page.getByRole("button", { name: "Build my plan" }).isEnabled(), true);
  assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateIn(34));
  assert.equal(await radio(page, "thu", 45).isChecked(), true);
  await context.close();
});

test("without JavaScript: the server validates, re-renders the errors, then redirects to the plan", async () => {
  const { page, context } = await open({ javaScriptEnabled: false, storage: {} });
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.waitForLoadState("networkidle");
  await page.getByText("Pick a date, or tick 'No date yet'.").waitFor();
  await page.getByText("Choose a time for Monday (0 is fine).").waitFor();
  assert.equal(await page.locator("#plan-date").getAttribute("autofocus"), "");
  await page.getByLabel("When is your exam?").fill(dateIn(34));
  await pickWeek(page, WEEK);
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.waitForURL(/\/plan\/preview\?plan=/);
  await context.close();
});

test("phone: native selects, the sticky button, and tap targets of 44 px", async () => {
  const { page, context } = await open({ viewport: PHONE });
  assert.equal(await page.locator(".plan-segs").first().isVisible(), false);
  const thursday = page.getByRole("combobox", { name: "Thursday" });
  await thursday.selectOption("45");
  const bar = await page.locator(".plan-submit-bar").evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { position: getComputedStyle(el).position, bottom: Math.round(box.bottom) };
  });
  assert.deepEqual(bar, { position: "fixed", bottom: PHONE.height });
  await page.getByLabel("When is your exam?").fill(dateIn(34));
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.getByText("Choose a time for Monday (0 is fine).").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "sel-mon");
  assert.equal(await page.getByRole("combobox", { name: "Monday" }).getAttribute("aria-invalid"), "true");
  for (const name of ["Same every weekday", "Weekends off"]) {
    const box = await page.getByRole("button", { name }).boundingBox();
    assert.ok(box.height >= 44, `${name} is ${box.height}px tall`);
  }
  await context.close();
});

test("week order follows the locale: Sunday first for en-US", async () => {
  const { page, context } = await open({ locale: "en-US" });
  const first = await page.locator(".plan-row").first().getAttribute("data-day");
  assert.equal(first, "sun");
  await context.close();
});

test("no email field, and axe finds nothing serious (filled and with errors)", async () => {
  const { page, context } = await open();
  assert.equal(await page.locator('input[type="email"], input[name*="mail" i], input[autocomplete="email"]').count(), 0);
  await page.addScriptTag({ path: AXE });
  const scan = () =>
    page.evaluate(async () => {
      const { violations } = await window.axe.run(document, { resultTypes: ["violations"] });
      return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
    });
  await pickWeek(page, WEEK);
  await page.waitForTimeout(300); // the last colour change has ended
  assert.deepEqual(await scan(), []);
  await page.getByRole("button", { name: "Build my plan" }).click();
  await page.locator("#plan-date-error").waitFor();
  await page.waitForTimeout(300); // the errors have faded in
  assert.deepEqual(await scan(), []);
  await context.close();
});
