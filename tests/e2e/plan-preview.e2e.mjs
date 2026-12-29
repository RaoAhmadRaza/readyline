// End-to-end checks for the plan preview and the free account offer (screen 8).
// Not part of `npm test`: it needs a running dev site (the sign-in link is read from the dev-only `devLink`) and Playwright.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/plan-preview.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { CHECK_KEY, finishedSession } from "./check-fixture.mjs";
import { dateFromToday, seedPlan, SLUG, TIME_ZONE, WEEK } from "./plan-fixture.mjs";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SETUP = `${BASE}/exams/${SLUG}/plan`;
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 740 };
// Under the 85% cutoff whichever weekday the 34 days start on.
const SHORT_WEEK = { mon: 15, tue: 15, wed: 15, thu: 0, fri: 0, sat: 120, sun: 120 };
const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

const email = (name) => `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;

async function context({ viewport = DESKTOP } = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", timezoneId: TIME_ZONE, isMobile: viewport.width < 768, hasTouch: viewport.width < 768 });
  await ctx.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  return ctx;
}

/** A guest with a plan, on its preview page. */
async function openPreview({ viewport, ...plan } = {}) {
  const ctx = await context({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const url = await seedPlan(page, BASE, plan);
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  await page.locator(".pp-summary").waitFor();
  return { ctx, page, errors, url };
}

const offerSend = (page) => page.waitForResponse((r) => r.url().endsWith("/api/auth/email-link"));

/** Sends the offer form and returns the dev-only sign-in link (read in Node: a page fetch's body can't be re-read). */
async function sendAndGetLink(page, address) {
  let link = null;
  await page.route("**/api/auth/email-link", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    link = json.devLink;
    await route.fulfill({ response, json });
  });
  await page.getByLabel("Email").fill(address);
  await page.getByRole("button", { name: "Send me a sign-in link" }).click();
  await page.getByRole("heading", { name: "Check your email." }).waitFor();
  assert.ok(link, "the dev server returns devLink");
  return link;
}

test("setup → preview: the setup answers and the check become the plan on screen", async () => {
  const ctx = await context();
  const page = await ctx.newPage();
  await ctx.addInitScript(([key, value]) => sessionStorage.getItem("s") || (localStorage.setItem(key, value), sessionStorage.setItem("s", "1")), [CHECK_KEY, JSON.stringify(finishedSession())]);
  await page.goto(SETUP, { waitUntil: "networkidle" });
  await page.getByLabel("When is your exam?").fill(dateFromToday(34));
  for (const [day, minutes] of Object.entries(WEEK)) {
    const name = minutes === 120 ? "120 minutes or more" : `${minutes} minutes`;
    await page.getByRole("radiogroup", { name: DAY_NAMES[day], exact: true }).getByRole("radio", { name, exact: true }).check();
  }
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith("/api/plan") && r.method() === "POST"),
    page.getByRole("button", { name: "Build my plan" }).click(),
  ]);
  assert.equal(request.postDataJSON().check.id, "sess-r1");
  await page.waitForURL(/\/plan\/preview\?plan=/);
  await page.locator(".pp-summary").waitFor();
  assert.equal(await page.getByRole("heading", { level: 1 }).textContent(), "34 days. Application development first.");
  assert.equal(await page.title(), "Your plan · B2C Commerce Developer · Readyline");
  const days = page.locator(".pp-days > li");
  assert.equal(await days.count(), 7);
  assert.match(await days.first().getAttribute("aria-label"), /, today[,:] /); // "today: rest day" on Wednesdays
  assert.match(await page.locator(".pp-fact").nth(1).textContent(), /6 hours 45 minutes/);
  assert.ok((await page.evaluate(() => window.__cls)) < 0.1);
  await ctx.close();
});

test("Read tasks link to the guide; gated tasks open an anchored note that leads to the email field", async () => {
  const { ctx, page, errors } = await openPreview();
  const read = page.getByRole("link", { name: /^Read: Controllers and routes/ });
  assert.equal(await read.getAttribute("href"), `/exams/${SLUG}/guide/application-development#controllers-and-routes`);

  const gated = page.getByRole("button", { name: "Reviews, 4 due. Needs a free account." }).first();
  await gated.click();
  const note = page.getByRole("dialog", { name: "Needs a free account" });
  await note.waitFor();
  // Anchored under the tapped task, not fixed under the strip.
  const [task, popup] = [await gated.boundingBox(), await note.boundingBox()];
  assert.ok(popup.y > task.y + task.height - 1 && popup.y < task.y + task.height + 40, JSON.stringify({ task, popup }));
  await page.keyboard.press("Escape");
  await note.waitFor({ state: "hidden" });

  await gated.press("Enter");
  await note.getByRole("button", { name: "Keep this plan free", exact: true }).click();
  await note.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "pp-email");
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("the offer: format error on submit, the sent state with masking, resend after 30 s", async () => {
  const ctx = await context();
  const page = await ctx.newPage();
  await page.clock.install();
  const url = await seedPlan(page, BASE);
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  const input = page.getByLabel("Email");
  await input.fill("ahmed@gmial");
  assert.equal(await page.locator("#pp-email-error").count(), 0, "no error while typing");
  await page.getByRole("button", { name: "Send me a sign-in link" }).click();
  assert.equal(await page.locator("#pp-email-error").textContent(), "That email doesn’t look right.");
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  assert.equal(await input.getAttribute("aria-describedby"), "pp-email-error");

  const address = email("a");
  await input.fill(address);
  const [response] = await Promise.all([offerSend(page), page.getByRole("button", { name: "Send me a sign-in link" }).click()]);
  assert.equal(response.status(), 202);
  await page.getByRole("heading", { name: "Check your email." }).waitFor();
  assert.equal(await page.locator(".pp-sent-text").textContent(), `We sent a link to a***@example.com. It works for 1 hour.`);
  assert.match(await page.locator(".pp-main").getByRole("status").first().textContent(), /We sent a link to a\*\*\*@example\.com/);
  const again = page.getByRole("button", { name: "Send again" });
  assert.equal(await again.isDisabled(), true);
  assert.equal(await page.locator(".pp-resend-wait").textContent(), "available in 30 s");
  await page.clock.runFor(31000);
  assert.equal(await again.isEnabled(), true);
  assert.equal(await page.locator(".pp-main").getByRole("status").first().textContent(), "Send again is available.");

  await page.getByRole("button", { name: "Use a different email" }).click();
  assert.equal(await page.getByLabel("Email").inputValue(), address);
  await page.waitForFunction(() => document.activeElement?.id === "pp-email", null, { polling: 50 }); // focused on the next frame
  await ctx.close();
});

test("the offer: the server error and the rate limit", async () => {
  const { ctx, page } = await openPreview();
  await page.getByLabel("Email").fill("fail-send@example.com");
  await page.getByRole("button", { name: "Send me a sign-in link" }).click();
  await page.getByText("We couldn’t send the email. Try again in a minute.").waitFor();

  const address = email("limit");
  const planId = new URL(page.url()).searchParams.get("plan");
  const statuses = await page.evaluate(
    async ({ address, planId }) => {
      const out = [];
      for (let i = 0; i < 5; i++) {
        const r = await fetch("/api/auth/email-link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: address, intent: "save-plan", planId }) });
        out.push(r.status);
      }
      return out;
    },
    { address, planId },
  );
  // The failed send above counts toward this device's 5 an hour.
  assert.deepEqual(statuses.slice(0, 4), [202, 202, 202, 202]);
  await page.getByLabel("Email").fill(address);
  await page.getByRole("button", { name: "Send me a sign-in link" }).click();
  await page.getByText("Too many tries. Wait a few minutes.").waitFor();
  await ctx.close();
});

test("time short: both choices rebuild the plan in place", async () => {
  const later = await openPreview({ minutes: SHORT_WEEK });
  const box = later.page.locator(".pp-check-wrap");
  assert.equal(await box.getAttribute("data-open"), "true");
  assert.match(await later.page.locator(".pp-check-text").first().textContent(), /about [5-9]\d% of what we’d plan/); // the exact share depends on the weekday
  const move = later.page.getByRole("button", { name: /^Move my exam to / });
  await move.click();
  await later.page.getByRole("status").filter({ hasText: "Plan updated." }).waitFor();
  assert.equal(await box.getAttribute("data-open"), null);
  assert.doesNotMatch(await later.page.getByRole("heading", { level: 1 }).textContent(), /^34 days/);
  const stored = await later.page.evaluate((slug) => JSON.parse(localStorage.getItem(`rl:plan-draft:${slug}`)), SLUG);
  assert.ok(stored.examDate > dateFromToday(34), "the draft holds the new date");
  assert.deepEqual(later.errors, []);
  await later.ctx.close();

  const focus = await openPreview({ minutes: SHORT_WEEK });
  await focus.page.getByRole("button", { name: "Keep my date, focus on the biggest sections" }).click();
  await focus.page.getByRole("status").filter({ hasText: "Plan updated." }).waitFor();
  assert.equal(await focus.page.locator(".pp-check-wrap").getAttribute("data-open"), null);
  assert.equal(await focus.page.getByRole("heading", { level: 1 }).textContent(), "34 days. Application development first.");
  await focus.ctx.close();
});

test("mock shortfall and no date: the honest notice and the target", async () => {
  const short = await openPreview({ minutes: { ...WEEK, sat: 60, sun: 15 } });
  assert.match(await short.page.locator(".pp-check").textContent(), /No day has that in the two weeks before your reviews-only days\./);
  assert.equal(await short.page.getByRole("link", { name: "Change my times" }).getAttribute("href"), `/exams/${SLUG}/plan`);
  await short.ctx.close();

  const target = await openPreview({ examDate: null });
  assert.equal(await target.page.getByRole("heading", { level: 1 }).textContent(), "6 weeks. Application development first.");
  assert.match(await target.page.locator(".pp-summary-foot").textContent(), /Target: 6 weeks from today/);
  assert.equal(await target.page.getByRole("link", { name: "Set a date" }).getAttribute("href"), `/exams/${SLUG}/plan`);
  await target.ctx.close();
});

test("an exam within 7 days: only the days left, the exam card, no summary", async () => {
  const { ctx, page } = await openPreview({ examDate: dateFromToday(5) });
  assert.equal(await page.locator(".pp-days > li").count(), 6);
  assert.match(await page.locator(".pp-days > li").last().getAttribute("aria-label"), /exam day, B2C Commerce Developer/);
  assert.equal(await page.locator(".pp-rest").count(), 0);
  assert.equal(await page.locator(".pp-offer").count(), 1);
  await ctx.close();
});

test("a plan older than 7 days: the banner rebuilds it from today", async () => {
  const ctx = await context();
  const page = await ctx.newPage();
  const url = await seedPlan(page, BASE);
  // The server dates plans by its own clock, so age this one on the way to the page.
  await page.route("**/api/plan/*", async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { plan: { ...data.plan, builtOn: dateFromToday(-9) } } });
  });
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  const banner = page.locator(".pp-stale");
  assert.match(await banner.textContent(), /^This plan started on \d{1,2} [A-Z][a-z]{2}\. Rebuild from today\?/);
  await banner.getByRole("button", { name: "Rebuild" }).click();
  await page.getByRole("status").filter({ hasText: "Plan updated." }).waitFor();
  assert.equal(await banner.count(), 0);
  await ctx.close();
});

test("phone: the offer right after week 1, a snapping strip, keyboard and arrow scrolling", async () => {
  const { ctx, page } = await openPreview({ viewport: PHONE });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), PHONE.width);
  const order = await page.evaluate(() => [...document.querySelectorAll(".pp-layout > *")].map((e) => e.className.split(" ")[0]));
  assert.deepEqual(order, ["pp-summary", "pp-week", "pp-offer-col", "pp-rest", "pp-links"]);
  const strip = page.locator(".pp-days");
  assert.equal(await strip.evaluate((e) => getComputedStyle(e).scrollSnapType), "x mandatory");
  await page.locator(".pp-days > li").nth(4).focus();
  assert.ok((await strip.evaluate((e) => e.scrollLeft)) > 0, "the focused card scrolled into view");
  await strip.evaluate((e) => (e.scrollLeft = 0));
  await page.getByRole("button", { name: "Next day" }).click();
  await page.waitForFunction(() => document.querySelector(".pp-days").scrollLeft > 100);
  for (const box of await page.locator(".pp-task-gated, .pp-strip-btn, .pp-pill").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
    assert.ok(box >= 44, `tap target ${box}px`);
  }
  await ctx.close();
});

test("sign-in link: a new account lands home; the same email from another device is asked before replacing", async () => {
  const address = email("migrate");
  const first = await openPreview();
  await first.page.goto(await sendAndGetLink(first.page, address), { waitUntil: "networkidle" });
  assert.match(first.page.url(), /\/home(#plan)?$/);
  await first.page.getByRole("heading", { level: 1, name: "Start here: your first practice set." }).waitFor();
  assert.equal(await first.page.evaluate((slug) => localStorage.getItem(`rl:plan:${slug}`), SLUG), null);
  // Signed in now: the guest preview sends them to their plan.
  await first.page.goto(`${BASE}${first.url}`, { waitUntil: "networkidle" });
  await first.page.waitForURL(/\/home#plan$/);
  await first.ctx.close();

  const second = await openPreview();
  await second.page.goto(await sendAndGetLink(second.page, address), { waitUntil: "networkidle" });
  await second.page.getByRole("heading", { name: "Replace your saved plan?" }).waitFor();
  await second.page.getByRole("button", { name: "Replace it" }).click();
  await second.page.waitForURL(/\/home/);
  await second.ctx.close();
});

test("honest gating: no password, no marketing box, no blur; no plan sends you to setup; axe finds nothing serious", async () => {
  const { ctx, page } = await openPreview();
  assert.equal(await page.locator('input[type="password"], input[type="checkbox"]').count(), 0);
  const blurred = await page.evaluate(() =>
    [...document.querySelectorAll("*")].filter((e) => /blur/.test(getComputedStyle(e).filter + getComputedStyle(e).backdropFilter)).map((e) => e.className),
  );
  assert.deepEqual(blurred, []);
  await page.addScriptTag({ path: AXE });
  const { violations } = await page.evaluate(() => window.axe.run(document.querySelector("main")));
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  assert.deepEqual(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), []);
  await ctx.close();

  const empty = await context();
  const fresh = await empty.newPage();
  await fresh.goto(`${BASE}/exams/${SLUG}/plan/preview`);
  await fresh.waitForURL(`${SETUP}`);
  await empty.close();
});
