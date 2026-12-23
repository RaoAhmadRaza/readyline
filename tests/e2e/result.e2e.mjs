// End-to-end checks for the check result (screen 6) and the review page.
// Not part of `npm test`: it needs a running site and Playwright, which the project does not install.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/result.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { CHECK_KEY, finishedSession, SLUG } from "./check-fixture.mjs";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const RESULT = `${BASE}/exams/${SLUG}/check/result`;
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 740 };

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open({ stored = finishedSession(), viewport = DESKTOP, reducedMotion = "reduce", url = RESULT, waitUntil = "networkidle" } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion, isMobile: viewport.width < 768, hasTouch: viewport.width < 768 });
  const page = await context.newPage();
  await page.addInitScript(
    ([key, value]) => {
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
      if (value && !sessionStorage.getItem("e2e-seeded")) {
        localStorage.setItem(key, value);
        const { exam, status } = JSON.parse(value); // the check always keeps its summary beside it
        localStorage.setItem(`rl:exam:${exam}`, JSON.stringify({ check: { status, answered: 10 } }));
        sessionStorage.setItem("e2e-seeded", "1");
      }
    },
    [CHECK_KEY, stored && JSON.stringify(stored)],
  );
  await page.goto(url, { waitUntil });
  return { context, page };
}

const lcdDigits = (page) => page.locator(".result-tile [data-lcd-ink]").evaluate((el) => el.textContent);
const width = (locator) => locator.evaluate((el) => el.getBoundingClientRect().width);

test("the spec's example: sentence, numbers, ranking and bar proportions", async () => {
  const { context, page } = await open();
  assert.equal(await page.locator("h1").innerText(), "You got 6 of 10. Application development is costing you the most. Start there.");
  assert.ok(await page.getByText("Score: 6 of 10").count());
  assert.ok(await page.getByText("3 were ‘I don’t know’.").isVisible());
  assert.match(await lcdDigits(page), /6/);
  for (const name of [
    "1 Application development Start here 53% of exam 3 of 5 right about 13 marks at risk",
    "2 Setup 11% of exam 0 of 1 right Based on 1 question. about 7 marks at risk",
    "3 Data management using Business Manager 24% of exam 2 of 3 right about 5 marks at risk",
    "4 Work with a B2C site 12% of exam 1 of 1 right Based on 1 question. 0 at risk",
  ]) {
    assert.equal(await page.getByRole("button", { name, exact: true }).count(), 1, name);
  }
  const tracks = await Promise.all([0, 1, 2, 3].map((i) => width(page.locator(".result-track").nth(i))));
  const fills = await Promise.all([0, 1, 2, 3].map((i) => width(page.locator(".result-fill").nth(i))));
  const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1.5, `${label}: ${actual} vs ${expected}`);
  near(tracks[1], (tracks[0] * 7) / 32, "Setup track");
  near(tracks[2], (tracks[0] * 14) / 32, "Data track");
  near(tracks[3], (tracks[0] * 7) / 32, "Site track");
  near(fills[0], (tracks[0] * 12.8) / 32, "App dev fill");
  near(fills[1], tracks[1], "Setup fill (all of it)");
  near(fills[2], (tracks[2] * 14) / 3 / 14, "Data fill");
  near(fills[3], 0, "Site fill");
  assert.match(await page.locator(".result-total").innerText(), /In total, about 25 of 60 exam marks look at risk\. The pass mark is 39 of 60\./);
  assert.equal(await page.evaluate(() => window.__cls), 0);
  await context.close();
});

/** Opens with motion on and waits for the intro to start: finished animations leave getAnimations(). */
async function openPlaying() {
  const opened = await open({ reducedMotion: "no-preference", waitUntil: "domcontentloaded" });
  await opened.page.waitForFunction(() => document.getAnimations().length > 0, null, { timeout: 5000 }).catch(() => {});
  return opened;
}

test("the intro ends within 2 s, and a click skips it", async () => {
  const { context, page } = await openPlaying();
  const end = await page.evaluate(() => Math.max(...document.getAnimations().map((a) => a.effect.getComputedTiming().endTime)));
  assert.ok(end > 0 && end <= 1800, `the intro ends at ${end} ms`);
  await context.close();

  const fresh = await openPlaying();
  assert.ok(await fresh.page.evaluate(() => document.getAnimations().length > 0), "still playing");
  await fresh.page.mouse.click(5, 300);
  assert.equal(await fresh.page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length), 0);
  assert.match(await lcdDigits(fresh.page), /6/);
  await fresh.context.close();
});

test("reduced motion: the final state at once, no animations", async () => {
  const { context, page } = await open();
  assert.equal(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length), 0);
  assert.match(await lcdDigits(page), /6/);
  await context.close();
});

test("an unfinished check goes back to its next question; nothing at all goes to the exam page", async () => {
  const inProgress = await open({ stored: finishedSession({ extra: { status: "in_progress" } }) });
  await inProgress.page.waitForURL(`**/exams/${SLUG}/check?q=10`);
  await inProgress.context.close();

  const nothing = await open({ stored: null });
  await nothing.page.waitForURL(`${BASE}/exams/${SLUG}`);
  await nothing.context.close();
});

test("with this device's copy gone, the result comes from the server", async () => {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.route("**/api/check/latest?*", (route) => route.fulfill({ json: { session: finishedSession() } }));
  await page.goto(RESULT, { waitUntil: "networkidle" });
  assert.match(await page.locator("h1").innerText(), /^You got 6 of 10\./);
  assert.ok(await page.evaluate((key) => localStorage.getItem(key), CHECK_KEY), "kept on this device again");
  await context.close();
});

test("a retake shows last time's score", async () => {
  const { context, page } = await open({ stored: finishedSession({ extra: { previousScore: 4 } }) });
  assert.ok(await page.getByText("Last time: 4 of 10").isVisible());
  await context.close();
});

test("an expanded row links to that answer on the review page", async () => {
  const { context, page } = await open();
  await page.getByRole("link", { name: /#B2C-0325/ }).click();
  await page.waitForURL(`**/exams/${SLUG}/check/review#q-6`);
  const card = page.locator("#q-6");
  await card.locator(".qc-card").waitFor();
  assert.match(await card.innerText(), /#B2C-0325/);
  const { top } = await card.evaluate((el) => el.getBoundingClientRect().toJSON());
  assert.ok(top >= 0 && top < 400, `card 6 starts at ${top}`);
  assert.equal(await page.locator(".review-chip").count(), 10);
  assert.equal(await page.locator(".review-card").count(), 10);
  assert.equal(await page.getByRole("button", { name: "Check answer" }).count(), 0, "read-only");
  await context.close();
});

test("phone: the plan button sticks to the bottom once the list is reached, and hides by the real one", async () => {
  const { context, page } = await open({ viewport: PHONE });
  const dock = page.locator(".result-dock");
  await page.locator(".result-list").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.equal(await dock.getAttribute("data-shown"), "true");
  await page.locator("[data-result-cta]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.equal(await dock.getAttribute("data-shown"), null);
  await context.close();
});

test("no email form, percentile or promise anywhere", async () => {
  for (const url of [RESULT, `${BASE}/exams/${SLUG}/check/review`]) {
    const { context, page } = await open({ url });
    await page.locator(".result-col h1, .review-card").first().waitFor();
    assert.equal(await page.locator("input[type=email], form").count(), 0, url);
    assert.doesNotMatch(await page.locator("main").innerText(), /e-?mail|percentile|you will pass|unlock|full report/i, url);
    await context.close();
  }
});

test("axe finds no serious problems", async () => {
  for (const [viewport, url] of [[DESKTOP, RESULT], [PHONE, RESULT], [DESKTOP, `${BASE}/exams/${SLUG}/check/review`]]) {
    const { context, page } = await open({ viewport, url });
    await page.locator(".result-col h1, .review-card").first().waitFor();
    await page.addScriptTag({ path: AXE });
    const { violations } = await page.evaluate(() => window.axe.run(document.querySelector("main")));
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    assert.deepEqual(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), [], url);
    await context.close();
  }
});
