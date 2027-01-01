// End-to-end checks for /method, /corrections, /updates and /refunds. Needs a running PRODUCTION site and
// Playwright (not installed by the project). The fixture checks need a dev server too (DEV_URL); they skip without it.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3103 \
//     DEV_URL=http://localhost:3000 node --test tests/e2e/trust-pages.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { READY } from "../../src/config/ready.ts";
import { REFUNDS } from "../../src/config/refunds.ts";
import { REVIEWS } from "../../src/config/reviews.ts";
import { SITE } from "../../src/config/site.ts";
import { RULES } from "../../src/mocks/check/questionLint.ts";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3103";
const DEV = process.env.DEV_URL;
const PAGES = ["method", "corrections", "updates", "refunds"];
const TITLES = {
  method: "How we make questions and decide you're ready | Readyline",
  corrections: "Corrections: every fixed question | Readyline",
  updates: "Updates after each Salesforce release | Readyline",
  refunds: "Refunds | Readyline",
};
const MAX_CLS = 0.002;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open(path, { base = BASE, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  await context.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const page = await context.newPage();
  await page.goto(`${base}/${path}`, { waitUntil: "load" });
  await page.waitForTimeout(400);
  return page;
}

const text = (page) => page.locator("main").innerText();

test("every page has the template: one H1, eyebrow, summary, date, contents, footer lines, title and canonical", async () => {
  for (const name of PAGES) {
    const page = await open(name);
    assert.equal(await page.title(), TITLES[name]);
    assert.equal(await page.locator("h1").count(), 1, name);
    assert.ok(await page.locator(".tp-eyebrow").isVisible());
    assert.ok(await page.locator(".tp-summary").isVisible());
    assert.match(await page.locator(".tp-updated").innerText(), /^Last updated \d{1,2} [A-Z][a-z]{2} \d{4}$/);
    assert.match(await page.locator('link[rel="canonical"]').getAttribute("href"), new RegExp(`/${name}$`));
    assert.equal(await page.locator('meta[name="robots"]').count(), 0, `${name} is indexable`);
    const body = await text(page);
    assert.ok(body.includes(`Something wrong on this page? Email ${SITE.supportEmail}.`));
    assert.ok(body.includes("Independent. Not affiliated with Salesforce."));
    assert.equal(await page.locator(`a[href="mailto:${SITE.supportEmail}"]`).first().getAttribute("aria-label"), `Email ${SITE.supportEmail}`);
    if (name !== "corrections") assert.ok(await page.getByRole("navigation", { name: "On this page" }).isVisible(), name);
    assert.ok((await page.evaluate(() => window.__cls)) < MAX_CLS, `${name} CLS`);
    await page.context().close();
  }
});

test("method prints its numbers from config and the linter, and invents no people or results", async () => {
  const page = await open("method");
  const body = await text(page);
  for (const fragment of [
    "45 of 60 for B2C Commerce Developer and 50 of 60 for Agentforce Sales Consultant",
    `${READY.marginPoints} points above the pass mark`,
    `at least ${READY.sectionMinPct}% across those two mocks`,
    `under ${READY.freshDays} days old`,
    `comes back ${REVIEWS.intervals.slice(0, -1).join(", ")} and ${REVIEWS.intervals.at(-1)} days later`,
    "180 mock + 20 check + 200 practice = 400 per exam",
    "(proposal)",
    "We never say \"you will pass\".",
    "Not enough answers yet.",
    "Our authors and checkers will be listed here by name",
    "COMING BEFORE LAUNCH",
    "Sites selling \"real exam questions\" break Salesforce's rules",
  ]) {
    assert.ok(body.includes(fragment), fragment);
  }
  for (const { label } of RULES) assert.ok(body.includes(label), label);
  const rows = await page.$$eval(".tp-table tbody tr", (trs) => trs.map((tr) => [...tr.children].map((cell) => cell.textContent.trim())));
  assert.deepEqual(rows, [
    ["Application development", "32", "30%", "≈ about 10"],
    ["Setup", "7", "60%", "≈ about 4"],
  ]);
  assert.deepEqual(await page.$$eval(".tp-steps li", (lis) => lis.map((li) => li.textContent)), ["Draft", "Expert check", "Second check", "Published", "Recheck due", "Retired"]);
  assert.equal(await page.locator(".tp-steps-line").getAttribute("aria-hidden"), "true");
  assert.equal(await page.locator(".tp-checks .sr-only").count(), RULES.length);
  assert.equal(await page.locator('main a[href="/updates"]').count(), 1);
  await page.context().close();
});

test("every public page has the site header and footer, once", async () => {
  const page = await open("method");
  const guide = "/exams/b2c-commerce-developer/guide";
  for (const path of ["/exams", "/pricing", "/method", "/corrections", "/updates", "/refunds", "/contact", "/privacy", "/terms", guide, `${guide}/setup`]) {
    await page.goto(new URL(path, page.url()).href);
    assert.deepEqual(await page.evaluate(() => [".nav", ".footer"].map((name) => [...document.querySelectorAll(name)].filter((el) => el.checkVisibility()).length)), [1, 1], path);
  }
  await page.context().close();
});

test("contents follow the scroll and mark the current section", async () => {
  const page = await open("method");
  await page.locator("#ready").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.tp-toc a[aria-current="location"]').innerText(), "When we say ready");
  await page.locator("#who").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.tp-toc a[aria-current="location"]').innerText(), "Who writes and checks");
  await page.context().close();
});

test("arriving at an anchor jumps there, focuses it and highlights it for 2 s; none with reduced motion", async () => {
  const page = await open("method#ready");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "ready");
  const [top, header] = await page.evaluate(() => [document.getElementById("ready").getBoundingClientRect().top, document.querySelector(".nav").getBoundingClientRect().bottom]);
  assert.ok(top >= header && top < header + 40, `the heading is at ${top}, right under the site header`);
  assert.equal(await page.locator("#ready").evaluate((el) => getComputedStyle(el).animationName), "tp-arrive");
  assert.equal(await page.locator("#ready").evaluate((el) => getComputedStyle(el).animationDuration), "2s");
  await page.context().close();

  const calm = await open("refunds#access", { reducedMotion: "reduce" });
  assert.equal(await calm.evaluate(() => document.activeElement?.id), "access");
  assert.equal(await calm.locator("#access").evaluate((el) => getComputedStyle(el).animationName), "none");
  await calm.context().close();
});

test("copy link copies the anchor URL, says 'Link copied' for 1.5 s and announces it", async () => {
  const page = await open("method", { permissions: ["clipboard-read", "clipboard-write"] });
  const button = page.getByRole("button", { name: "Copy link to Why mocks stay unseen" });
  await button.hover();
  await page.getByText("Copy link", { exact: true }).waitFor();
  await button.click();
  await page.getByText("Link copied", { exact: true }).first().waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /\/method#pools$/);
  // Announced a frame after the tooltip (cleared first, so a repeat is read out again).
  await page.waitForFunction(() => document.querySelector('[aria-live="polite"]')?.textContent === "Link copied");
  await page.mouse.move(0, 0);
  await page.waitForTimeout(1700);
  assert.equal(await page.locator(".tp-tooltip").count(), 0);
  await page.context().close();
});

test("corrections in production: empty, and the sample rows can't be switched on", async () => {
  const page = await open("corrections?fixture=1");
  assert.ok((await text(page)).includes("No corrections yet. When we fix a question, it appears here with what was wrong."));
  assert.equal(await page.locator(".tp-fix").count(), 0);
  const api = await (await fetch(`${BASE}/api/corrections?fixture=1`)).json();
  assert.equal(api.total, 0);
  assert.equal((await fetch(`${BASE}/api/corrections?exam=zz`)).status, 400);
  await page.context().close();
});

test("corrections with the dev fixture: filters, search, normalising, no match, URL state and noindex", { skip: !DEV && "set DEV_URL" }, async () => {
  const page = await open("corrections?fixture=1", { base: DEV });
  await page.locator(".tp-fix").first().waitFor();
  assert.equal(await page.locator(".tp-fix").count(), 3);
  // Nothing is announced on arrival; only after the learner changes something.
  assert.equal(await page.locator('.tp-read [aria-live="polite"]').innerText(), "");
  assert.deepEqual(await page.$$eval("h2[data-toc]", (h2s) => h2s.map((h) => h.textContent)), ["December 2026", "November 2026"]);
  assert.ok((await text(page)).includes("Showing 3 of 3"));
  assert.ok((await page.locator("#B2C-0325").innerText()).includes("Yes · learners who answered it were rescored on 27 Nov 2026"));
  assert.ok((await page.locator("#B2C-0142").innerText()).includes("No · the right answer did not change"));

  await page.getByRole("button", { name: "Agentforce Sales Consultant" }).click();
  await page.getByText("No corrections for Agentforce Sales Consultant yet.").waitFor();
  await page.waitForFunction(() => document.querySelector('.tp-read [aria-live="polite"]')?.textContent === "0 corrections shown");
  assert.equal(await page.getByRole("button", { name: "Agentforce Sales Consultant" }).getAttribute("aria-pressed"), "true");
  assert.match(page.url(), /exam=afs/);

  await page.getByRole("button", { name: "All" }).click();
  await page.getByRole("searchbox", { name: "Find a reference" }).fill("b2c0142");
  await page.waitForFunction(() => document.querySelectorAll(".tp-fix").length === 1);
  assert.equal(await page.locator(".tp-fix").getAttribute("id"), "B2C-0142");
  assert.match(page.url(), /q=B2C-0142/);
  assert.equal(await page.locator('meta[name="robots"]').getAttribute("content"), "noindex");

  await page.getByRole("searchbox", { name: "Find a reference" }).fill("B2C-9999");
  await page.getByText("No correction for #B2C-9999. That question hasn’t needed one.").waitFor();
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.waitForFunction(() => document.querySelectorAll(".tp-fix").length === 3);
  await page.context().close();

  // A link from an explanation lands on the card once it has loaded.
  const linked = await open("corrections?fixture=1#B2C-0217", { base: DEV });
  await linked.waitForFunction(() => document.activeElement?.id === "B2C-0217");
  // Filtering afterwards keeps focus in the search box (the arrival happens once).
  const box = linked.getByRole("searchbox", { name: "Find a reference" });
  await box.fill("B2C-02");
  await linked.waitForFunction(() => document.querySelectorAll(".tp-fix").length === 1);
  await linked.waitForTimeout(200);
  assert.equal(await linked.evaluate(() => document.activeElement?.id), "tp-ref");
  await linked.context().close();
});

test("updates: release pills read their status, RSS is valid, and drafts stay out of production", async () => {
  const page = await open("updates");
  const said = await page.$$eval(".tp-release .sr-only", (spans) => spans.map((s) => s.textContent));
  assert.deepEqual(said, ["Summer '26, rechecked", "Winter '27, rechecked", "Spring '27, in review"]);
  assert.ok((await text(page)).includes("Release names and dates follow Salesforce’s public release calendar."));
  assert.equal(await page.locator(".tp-entry").count(), 0, "sample entries are drafts");
  assert.equal(await page.getByRole("link", { name: "Follow by RSS" }).getAttribute("href"), "/updates.xml");

  const response = await page.request.get(`${BASE}/updates.xml`);
  assert.match(response.headers()["content-type"], /application\/rss\+xml/);
  const xml = await response.text();
  const parsed = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, "application/xml");
    return { error: doc.querySelector("parsererror")?.textContent ?? null, version: doc.documentElement.getAttribute("version"), items: doc.querySelectorAll("item").length };
  }, xml);
  assert.deepEqual(parsed, { error: null, version: "2.0", items: 0 });
  await page.context().close();
});

test("updates in development: entries show their computed counts and links", { skip: !DEV && "set DEV_URL" }, async () => {
  const page = await open("updates", { base: DEV });
  const release = page.locator('[id="2026-12-02-winter-27-b2c"]');
  assert.equal(await release.locator(".tp-counts").innerText(), "60 questions rechecked · 2 updated · 0 retired · 12 added");
  assert.equal(await release.getByRole("link", { name: "Guide: Cartridge paths →" }).getAttribute("href"), "/exams/b2c-commerce-developer/guide/setup#cartridge-paths");
  assert.equal(await release.getByRole("link", { name: "Correction #B2C-0217 →" }).getAttribute("href"), "/corrections#B2C-0217");
  const rules = page.locator('[id="2026-12-12-ready-line"]');
  assert.ok((await rules.innerText()).includes("Why:"));
  assert.equal(await rules.getByRole("link", { name: /Method/ }).getAttribute("href"), "/method#ready");
  await page.context().close();
});

test("refunds prints the rule from config; the legal note is dev-only", async () => {
  const page = await open("refunds");
  const body = await text(page);
  assert.ok(body.includes(`Full refund within ${REFUNDS.windowDays} days if you started fewer than two mocks.`));
  assert.ok(body.includes(`We reply within ${REFUNDS.replyTime}.`));
  assert.ok(body.includes("Account → Receipts → Request refund"));
  assert.ok(body.includes('"Started a mock" means you pressed "Start the clock" on it.'));
  assert.ok(!body.includes("Wording to be checked"));
  assert.deepEqual(await page.$$eval("main h2", (h2s) => h2s.map((h) => h.textContent)), ["The rule", "How to ask", "How long it takes", "Your access", "Outside the rule"]);
  await page.context().close();
});

test("phone and 200% zoom: a Contents sheet instead of the column, no sideways scroll, 44 px targets", async () => {
  for (const width of [375, 720]) {
    for (const name of PAGES) {
      const page = await open(name, { viewport: { width, height: 800 } });
      assert.ok(!(await page.locator(".tp-nav").isVisible()), `${name} @${width}: column hidden`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${name} @${width}: no sideways scroll`);
      const small = await page.$$eval("main button, main input, .tp-entry-links a, .tp-rss", (els) =>
        els.filter((el) => el.offsetParent && el.getBoundingClientRect().height < 44).map((el) => el.outerHTML.slice(0, 80)),
      );
      assert.deepEqual(small, [], `${name} @${width}`);
      await page.context().close();
    }
  }
  const page = await open("refunds", { viewport: { width: 375, height: 800 } });
  await page.getByRole("button", { name: "Contents" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Your access" }).click();
  await page.waitForFunction(() => document.activeElement?.id === "access");
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.context().close();
});

test("no claims we can't show: no learner counts, pass rates or 'trusted by'", async () => {
  for (const name of PAGES) {
    const page = await open(name);
    const body = await text(page);
    assert.doesNotMatch(body, /trusted by|\d[\d,]*\+? (learners|students|users)|pass rate|\d+% (of learners )?pass/i, name);
    await page.context().close();
  }
});

test("axe: no violations on any page", async () => {
  for (const name of PAGES) {
    const page = await open(name);
    await page.addScriptTag({ path: AXE });
    const violations = await page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.length}`));
    assert.deepEqual(violations, [], name);
    await page.context().close();
  }
});
