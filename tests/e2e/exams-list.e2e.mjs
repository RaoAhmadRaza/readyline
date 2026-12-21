// End-to-end checks for /exams. Needs a running site and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/exams-list.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const URL = `${BASE}/exams`;
const B2C = "b2c-commerce-developer";

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** Opens /exams with `storage` already on the device, measuring layout shift from the start. */
async function open(storage = {}, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
  await context.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    window.__cls = 0;
    window.__chipShifts = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        window.__cls += entry.value;
        // Anything at or below the chips moving would mean the chips pushed it.
        if (entry.sources.some(({ node }) => node?.closest?.(".exams-foot, .exams-vote"))) window.__chipShifts += 1;
      }
    }).observe({ type: "layout-shift", buffered: true });
  }, storage);
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: "load" });
  await page.waitForTimeout(800);
  return { context, page };
}

const mockVote = (page, view, status = 200) =>
  page.route("**/api/vote", (route) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ success: status === 200, ...view }) }));

test("clicking anywhere on a card opens its exam page", async () => {
  const { context, page } = await open();
  // The stretched link lies over the cover, so click the spot rather than the element.
  const box = await page.locator(`[data-exam="${B2C}"] .exams-cover`).boundingBox();
  await page.mouse.click(box.x + box.width / 3, box.y + box.height / 2);
  await page.waitForURL(`**/exams/${B2C}`);
  await context.close();
});

test("each card is one tab stop, named for its exam", async () => {
  const { context, page } = await open();
  for (const card of await page.locator("[data-exam]").all()) {
    const stops = await card.evaluate((el) => [...el.querySelectorAll("a, button, input, [tabindex]")].filter((n) => n.tabIndex >= 0).length);
    assert.equal(stops, 1);
  }
  assert.equal(await page.getByRole("link", { name: "Try question 1, B2C Commerce Developer" }).count(), 1);
  await context.close();
});

test("progress chips come from this device's storage, with no layout shift", async () => {
  const { context, page } = await open({
    [`rl:exam:${B2C}`]: JSON.stringify({ check: { status: "finished", answered: 10, score: 6 } }),
    "rl:exam:agentforce-sales-consultant": JSON.stringify({ check: { status: "in_progress", answered: 3 } }),
  });
  assert.equal(await page.getByText("Your check: 6 of 10").isVisible(), true);
  assert.equal(await page.getByText("Check in progress, question 4").isVisible(), true);
  assert.equal(await page.locator(`[data-exam="${B2C}"] [data-chip="check-progress"]`).isVisible(), false);
  assert.equal(await page.evaluate(() => window.__chipShifts), 0);
  // The only shift left is JetBrains Mono swapping in (the layout loads it with preload: false): about 0.001.
  assert.ok((await page.evaluate(() => window.__cls)) < 0.005);
  await context.close();
});

test("vote below the threshold: no numbers, and the helper line says why", async () => {
  const { context, page } = await open();
  await mockVote(page, { showResults: false });
  await page.getByText("Platform Developer").click();
  await page.getByRole("button", { name: "Vote" }).click();
  await page.getByText("Vote counted. Results appear once enough people vote.").waitFor();
  assert.equal(await page.locator(".exams-vote-pct").count(), 0);
  assert.equal(await page.getByLabel("Email address").isVisible(), true);
  await context.close();
});

test("vote above the threshold: result bars and percentages", async () => {
  const { context, page } = await open();
  await mockVote(page, { showResults: true, totals: [{ id: "pd", pct: 50 }, { id: "adm", pct: 30 }, { id: "b2ca", pct: 20 }] });
  await page.getByText("Platform Administrator").click();
  await page.getByRole("button", { name: "Vote" }).click();
  await page.getByText("Vote counted.", { exact: true }).waitFor();
  assert.equal(await page.locator(".exams-vote-bar").count(), 3);
  assert.deepEqual(await page.locator(".exams-vote-pct").allTextContents(), ["50%", "30%", "20%"]);
  await context.close();
});

test("a failed vote keeps the choice and offers to try again", async () => {
  const { context, page } = await open();
  await mockVote(page, {}, 500);
  await page.getByText("B2C Commerce Architect").click();
  await page.getByRole("button", { name: "Vote" }).click();
  await page.getByText("Couldn't send your vote. Try again.").waitFor();
  assert.equal(await page.getByRole("radio", { name: "B2C Commerce Architect" }).isChecked(), true);
  assert.equal(await page.getByRole("button", { name: "Vote" }).isVisible(), true);
  await context.close();
});

test("return visits: 'Vote counted', or the thanks line when an email was given", async () => {
  const voted = await open({ "readyline:vote": "pd" });
  await voted.page.getByText("Vote counted. Results appear once enough people vote.").waitFor();
  assert.equal(await voted.page.getByRole("radio", { name: "Platform Developer" }).isChecked(), true);
  await voted.context.close();
  const emailed = await open({ "readyline:vote": "pd", "readyline:vote-email": "1" });
  await emailed.page.getByText("Thanks, we'll email you when it opens.").waitFor();
  assert.equal(await emailed.page.getByLabel("Email address").count(), 0);
  await emailed.context.close();
});

test("ItemList JSON-LD lists the active exam pages", async () => {
  const { context, page } = await open();
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  assert.equal(data["@type"], "ItemList");
  assert.deepEqual(
    data.itemListElement.map(({ position, url }) => [position, new globalThis.URL(url).pathname]),
    [
      [1, `/exams/${B2C}`],
      [2, "/exams/agentforce-sales-consultant"],
    ],
  );
  assert.equal(await page.locator("h1").count(), 1);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href").then((href) => new globalThis.URL(href).pathname), "/exams");
  await context.close();
});

test("reduced motion: bars are full width at once and cards never lift", async () => {
  const { context, page } = await open({}, { reducedMotion: "reduce" });
  const bar = page.locator(".exams-bar-fill").first();
  assert.equal(await bar.evaluate((el) => getComputedStyle(el).scale), "none");
  await page.locator(`[data-exam="${B2C}"]`).hover();
  assert.equal(await page.locator(`[data-exam="${B2C}"]`).evaluate((el) => getComputedStyle(el).translate), "none");
  await context.close();
});

test("axe: no serious or critical violations, before and after voting", async () => {
  const { context, page } = await open();
  const scan = async () => {
    await page.addScriptTag({ path: AXE });
    const { violations } = await page.evaluate(() => window.axe.run(document.querySelector("main")));
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`);
  };
  assert.deepEqual(await scan(), []);
  await mockVote(page, { showResults: false });
  await page.getByText("Platform Developer").click();
  await page.getByRole("button", { name: "Vote" }).click();
  await page.getByLabel("Email address").waitFor();
  assert.deepEqual(await scan(), []);
  await context.close();
});
