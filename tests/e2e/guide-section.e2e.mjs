// End-to-end checks for a study guide section page. Needs a running site and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/guide-section.e2e.mjs
// CHROME=<path> uses an already downloaded Chromium instead of Playwright's own.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const B2C = "b2c-commerce-developer";
const APP = `${BASE}/exams/${B2C}/guide/application-development`;
const SETUP = `${BASE}/exams/${B2C}/guide/setup`;

let browser;
before(async () => (browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})));
after(() => browser.close());

async function open(url = APP, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(15_000);
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await hydrated(page);
  return { context, page };
}

/** React has attached to the page (its fiber keys are on hydrated nodes). Steadier than "networkidle". */
const hydrated = (page) =>
  page.waitForFunction(() => Object.keys(document.querySelector(".gs-contents-btn") ?? {}).some((key) => key.startsWith("__react")));

const currentTopic = (page) => page.locator('.gs-nav a[aria-current="location"] .gs-toc-title').textContent();

test("the contents marks the topic being read, and follows scrolling", async () => {
  const { context, page } = await open();
  assert.equal(await currentTopic(page), "Controllers and routes");
  await page.evaluate(() => window.scrollTo(0, document.getElementById("models-and-decorators").offsetTop - 100));
  await page.waitForFunction(() => document.querySelector('.gs-nav a[aria-current]')?.textContent.includes("Models and decorators"));
  // A long jump that carries several titles past the top 30% at once.
  await page.keyboard.press("End");
  await page.waitForFunction(() => document.querySelector('.gs-nav a[aria-current]')?.textContent.includes("OCAPI and SCAPI"));
  await page.keyboard.press("Home");
  await page.waitForFunction(() => document.querySelector('.gs-nav a[aria-current]')?.textContent.includes("Controllers and routes"));
  assert.equal(await page.locator('.gs-nav a[aria-current]').count(), 1);
  await context.close();
});

test("copy link and copy code put the right text on the clipboard and swap their labels", async () => {
  const { context, page } = await open(APP, { permissions: ["clipboard-read", "clipboard-write"] });
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());

  await page.getByRole("heading", { level: 2, name: "Controllers and routes" }).hover();
  await page.getByRole("button", { name: "Copy link to Controllers and routes" }).click();
  assert.equal(await clipboard(), `${APP}#controllers-and-routes`);
  await page.locator(".gs-tooltip", { hasText: "Link copied" }).waitFor();

  await page.getByRole("button", { name: "Copy code from Product.js" }).click();
  const code = await clipboard();
  assert.match(code, /^'use strict';\nvar server = require\('server'\);/);
  assert.doesNotMatch(code, /^\s*\d+\s/m, "no line numbers");
  const button = page.locator(".gs-code-copy").first();
  assert.equal((await button.textContent()).trim(), "Copied");
  await page.waitForFunction(() => document.querySelector(".gs-code-copy").textContent.trim() === "Copy code", null, { timeout: 2500 });
  await context.close();
});

test("the quick check: no answers in the HTML, the contents mark appears and survives a reload", async () => {
  const html = await (await fetch(APP)).text();
  assert.ok(!html.includes("Runs after the base route"), "no reasons before checking");
  assert.ok(!html.includes("correctOptionIds"), "no answer key before checking");

  const { context, page } = await open();
  const card = page.locator(".gs-check").first();
  assert.equal(await card.getByRole("button", { name: "I don't know" }).count(), 0, "no I don't know");
  await card.locator(".qc-option-hit").nth(1).click();
  await card.getByRole("button", { name: "Check answer" }).click();
  await card.locator(".qc-verdict", { hasText: "Correct." }).waitFor();
  assert.equal(await card.locator(".qc-next").count(), 0, "no Next button");

  const firstMark = page.locator('.gs-nav a[href="#controllers-and-routes"] .gs-toc-mark');
  assert.equal(await firstMark.getAttribute("data-mark"), "right");
  assert.match(await page.locator('.gs-nav a[href="#controllers-and-routes"]').textContent(), /answered correctly/);

  await page.reload({ waitUntil: "load" });
  await hydrated(page);
  assert.equal(await firstMark.getAttribute("data-mark"), "right");
  await card.locator(".qc-verdict").waitFor();
  await card.getByRole("button", { name: "Try again" }).click();
  assert.equal(await card.locator(".qc-verdict").count(), 0);
  await card.getByRole("button", { name: "Check answer" }).waitFor();
  await context.close();
});

test("arriving from an explanation link focuses the topic title and highlights it", async () => {
  const { context, page } = await open(`${SETUP}#cartridge-paths`);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "cartridge-paths");
  assert.equal(await page.locator("#cartridge-paths").evaluate((h) => getComputedStyle(h).animationName), "gs-arrive");
  const top = await page.locator("#cartridge-paths").evaluate((h) => h.getBoundingClientRect().top);
  assert.ok(top >= 0 && top < 200, `title near the top (${top})`);
  await context.close();

  const reduced = await open(`${SETUP}#cartridge-paths`, { reducedMotion: "reduce" });
  assert.equal(await reduced.page.evaluate(() => document.activeElement?.id), "cartridge-paths");
  assert.equal(await reduced.page.locator("#cartridge-paths").evaluate((h) => getComputedStyle(h).animationName), "none");
  await reduced.context.close();
});

test("guest practice opens an inline panel; the account form appears; Not now closes it and returns focus", async () => {
  const { context, page } = await open();
  const practise = page.getByRole("button", { name: "Practise Application development" });
  await practise.click();
  const panel = page.locator(".gs-offer");
  await panel.getByText("Practice needs a free account").waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0, "inline, not a modal");
  await panel.getByRole("button", { name: "Create a free account" }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("type")), "email");

  await practise.click(); // close
  await practise.click(); // open again: the offer starts over
  await panel.getByRole("button", { name: "Not now" }).click();
  assert.equal(await panel.count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Practise Application development");
  await context.close();
});

test("previous and next follow the official order and wrap around", async () => {
  const { context, page } = await open();
  const cards = page.locator(".gs-pager-card");
  assert.match(await cards.nth(0).textContent(), /Section 3.*Data management/i);
  assert.equal(await cards.nth(1).getAttribute("href"), `/exams/${B2C}/guide/setup`);
  await context.close();
});

test("the report link opens the report dialog with the current topic's title", async () => {
  const { context, page } = await open();
  await page.evaluate(() => window.scrollTo(0, document.getElementById("isml-templates").offsetTop - 100));
  await page.waitForFunction(() => document.querySelector('.gs-nav a[aria-current]')?.textContent.includes("ISML templates"));
  await page.getByRole("button", { name: "Found a mistake? Report it" }).click();
  // The click can scroll the page a little, which may already make the next topic the current one.
  await page.getByRole("dialog", { name: /^Report a problem with (ISML templates|OCAPI and SCAPI)$/ }).waitFor();
  await context.close();
});

test("on a phone the contents open in a bottom sheet, and a topic jumps there and takes focus", async () => {
  const { context, page } = await open(APP, { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  assert.equal(await page.locator(".gs-nav").isVisible(), false);
  await page.getByRole("button", { name: /Contents/ }).click();
  const sheet = page.getByRole("dialog", { name: "Contents" });
  await sheet.getByRole("link", { name: /Hooks and extension points/ }).click();
  await sheet.waitFor({ state: "detached" });
  await page.waitForFunction(() => document.activeElement?.id === "hooks-and-extension-points");
  assert.ok(page.url().endsWith("#hooks-and-extension-points"));
  await page.getByRole("button", { name: /Contents · Hooks and extension points/ }).waitFor();
  await context.close();
});

test("at 200% zoom the contents become the button, with no sideways scrolling", async () => {
  // 1440 px of screen at 200% zoom is 720 CSS px.
  const { context, page } = await open(APP, { viewport: { width: 720, height: 450 } });
  assert.equal(await page.locator(".gs-nav").isVisible(), false);
  assert.ok(await page.locator(".gs-contents-btn").isVisible());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await context.close();
});

test("print shows the H1, the facts and every topic, without controls", async () => {
  const { context, page } = await open();
  await page.emulateMedia({ media: "print" });
  for (const hidden of [".gs-nav", ".gs-end", ".gs-code-copy", ".gs-check .qc-actions"]) {
    assert.equal(await page.locator(hidden).first().isVisible(), false, hidden);
  }
  assert.ok(await page.locator("h1").isVisible());
  assert.ok(await page.locator(".gs-facts").isVisible());
  assert.equal(await page.locator(".gs-h2:visible").count(), 11);
  assert.equal(await page.locator(".gs-code-pre").first().evaluate((pre) => getComputedStyle(pre).whiteSpace), "pre-wrap");
  const after = await page.locator(".gs-sources a").first().evaluate((a) => getComputedStyle(a, "::after").content);
  assert.match(after, /developer\.salesforce\.com/);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/guide-print.png`, fullPage: true });
  await context.close();
});

test("Article and BreadcrumbList structured data", async () => {
  const { context, page } = await open();
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const article = data["@graph"].find((item) => item["@type"] === "Article");
  const crumbs = data["@graph"].find((item) => item["@type"] === "BreadcrumbList");
  assert.equal(article.headline, "Application development: B2C Commerce Developer study guide");
  assert.equal(article.author.name, "Readyline");
  assert.equal(article.dateModified, "2026-12-12");
  assert.deepEqual(
    crumbs.itemListElement.map(({ name }) => name),
    ["Exams", "B2C Commerce Developer", "Study guide", "Application development"],
  );
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), new URL(`/exams/${B2C}/guide/application-development`, "http://localhost:3000").href);
  await context.close();
});

test("the marks-at-risk strip shows only with a finished check, before paint and without reserved space", async () => {
  const { context, page } = await open();
  assert.equal(await page.locator(".gs-strip:visible").count(), 0);
  // A finished check where every application-development answer was wrong.
  await page.evaluate((exam) => {
    const order = ["chk_b2c_0142", "chk_b2c_0105", "a", "b", "c", "d", "e", "f", "g", "h"];
    localStorage.setItem(`rl:check:${exam}`, JSON.stringify({ exam, status: "finished", order, answers: Object.fromEntries(order.map((id) => [id, { correct: false }])) }));
  }, B2C);
  await page.reload({ waitUntil: "load" });
  const strip = page.locator('.gs-strip[data-variant="some"]');
  assert.ok(await strip.isVisible());
  assert.match(await strip.textContent(), /≈ 32 marks at risk in your check\. Start with the first topic\./);
  await context.close();
});

test("no sign-up wall, no blur, and no serious accessibility problems", async () => {
  const { context, page } = await open();
  assert.equal(await page.getByRole("dialog").count(), 0);
  const blurred = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((el) => getComputedStyle(el).filter.includes("blur")).length);
  assert.equal(blurred, 0);
  assert.ok(await page.getByText("passes control on, then the page renders").isVisible());
  await page.addScriptTag({ path: AXE });
  const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ["violations"] }));
  const serious = violations.filter(({ impact }) => impact === "serious" || impact === "critical");
  assert.deepEqual(
    serious.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`),
    [],
  );
  await context.close();
});

test("arriving below checked quick checks still lands on the topic title", async () => {
  const { context, page } = await open();
  for (const i of [0, 1, 2]) {
    const card = page.locator(".gs-check").nth(i);
    await card.locator(".qc-option-hit").first().click();
    await card.getByRole("button", { name: "Check answer" }).click();
    await card.locator(".qc-verdict").waitFor();
  }
  // A fresh load with the hash: three restored cards (with their explanations) sit above the target.
  const fresh = await context.newPage();
  await fresh.goto(`${APP}#hooks-and-extension-points`, { waitUntil: "load" });
  await hydrated(fresh);
  await fresh.locator(".gs-check").nth(2).locator(".qc-verdict").waitFor();
  assert.equal(await fresh.evaluate(() => document.activeElement?.id), "hooks-and-extension-points");
  const top = await fresh.locator("#hooks-and-extension-points").evaluate((h) => h.getBoundingClientRect().top);
  assert.ok(top >= 0 && top < 200, `title near the top (${top})`);
  await context.close();
});

test("tapping the topic you are already on in the sheet keeps focus on its title", async () => {
  const { context, page } = await open(`${APP}#isml-templates`, { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await page.getByRole("button", { name: /Contents/ }).click();
  await page.getByRole("dialog", { name: "Contents" }).getByRole("link", { name: /ISML templates/ }).click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "isml-templates");
  await context.close();
});

test("the pre-paint script shows the strip on its own, before React loads", async () => {
  const { context, page } = await open();
  await page.evaluate((exam) => {
    const order = ["chk_b2c_0142", "chk_b2c_0105", "a", "b", "c", "d", "e", "f", "g", "h"];
    localStorage.setItem(`rl:check:${exam}`, JSON.stringify({ exam, status: "finished", order, answers: Object.fromEntries(order.map((id) => [id, { correct: true }])) }));
  }, B2C);
  // No JavaScript files: only the inline script can pick the strip.
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => route.abort());
  await page.reload({ waitUntil: "load" });
  assert.equal(await page.locator(".gs-band").getAttribute("data-rl-risk"), "zero");
  assert.ok(await page.locator('.gs-strip[data-variant="zero"]').isVisible());
  await context.close();
});
