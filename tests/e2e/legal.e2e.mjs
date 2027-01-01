// End-to-end checks for /privacy and /terms on a pre-launch build (chips and the draft banner showing). Needs a
// running site and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/legal.e2e.mjs
// CHROME=<path> uses an already downloaded Chromium instead of Playwright's own.
import "../helpers/resolve-ts.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const { STORAGE } = await import("../../src/config/storage.ts");
const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const NAVY = "rgb(3, 45, 96)";

let browser;
before(async () => (browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})));
after(() => browser.close());

async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(15_000);
  const page = await context.newPage();
  await page.goto(`${BASE}${path}`, { waitUntil: "load" });
  await hydrated(page);
  return { context, page };
}

/** React has attached (its fiber keys are on hydrated nodes). */
const hydrated = (page) =>
  page.waitForFunction(() => Object.keys(document.querySelector(".tp-copylink") ?? {}).some((key) => key.startsWith("__react")));

for (const [path, title, h1, plainLines, sections] of [
  ["/privacy", "Privacy | Readyline", "Privacy.", 4, 8],
  ["/terms", "Terms | Readyline", "Terms.", 5, 13],
]) {
  test(`${path}: the template, the summary box and the bottom line`, async () => {
    const { context, page } = await open(path);
    assert.equal(await page.title(), title);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator("h1").textContent(), h1);
    // The top band sits on the same container as the body.
    const [bandX, navX] = await page.evaluate(() => [
      Math.round(document.querySelector(".tp-head").getBoundingClientRect().x),
      Math.round(document.querySelector(".tp-aside").getBoundingClientRect().x),
    ]);
    assert.equal(bandX, navX);
    assert.equal(await page.locator(".tp-toc a").count(), sections);
    // Contents links as on the other trust pages: never link blue; the current one navy and bold.
    const linkColors = await page.locator(".tp-toc a").evaluateAll((links) => links.map((a) => getComputedStyle(a).color));
    assert.ok(!linkColors.includes("rgb(11, 95, 217)"), linkColors.join());
    const current = page.locator(".tp-toc a[aria-current]");
    assert.equal(await current.textContent(), "In plain words");
    assert.deepEqual(await current.evaluate((a) => [getComputedStyle(a).color, Number(getComputedStyle(a).fontWeight) >= 600]), [NAVY, true]);
    assert.equal(await page.locator(".lg-plain-list li").count(), plainLines);
    assert.equal(await page.locator(".lg-plain-label").evaluate((h) => h.tagName), "H2");
    assert.match(await page.locator(".tp-end").innerText(), /Something wrong on this page\? Email support@readyline\.example\.\s+Independent\. Not affiliated with Salesforce\./);
    assert.match(await page.locator(".tp-updated").textContent(), /^Last updated \d{1,2} [A-Z][a-z]{2} \d{4}$/);
    assert.match(await page.locator('link[rel="canonical"]').getAttribute("href"), new RegExp(`${path}$`));
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').last().textContent());
    assert.equal(data["@type"], "WebPage");
    assert.match(data.dateModified, /^\d{4}-\d{2}-\d{2}$/);
    await context.close();
  });
}

test("pre-launch: the draft banner counts the open values and /dev/legal-todo lists each with its file and line", async () => {
  const { context, page } = await open("/privacy");
  const banner = await page.locator(".lg-draft").textContent();
  const count = Number(/(\d+) values to confirm/.exec(banner)[1]);
  assert.ok(count > 10);
  // Above the top band.
  assert.ok(await page.evaluate(() => document.querySelector(".lg-draft").getBoundingClientRect().bottom <= document.querySelector(".tp-band").getBoundingClientRect().top));
  await page.locator(".lg-draft a").click();
  await page.waitForURL(/\/dev\/legal-todo$/);
  const items = await page.locator(".legal-todo li").allTextContents();
  assert.equal(items.length, count);
  assert.ok(items.every((item) => /src\/config\/(legal|processors)\.ts:\d+$/.test(item)), items.join("\n"));
  assert.ok(items.some((item) => item.startsWith("Company legal name src/config/legal.ts:")));
  await context.close();
});

test("chips: named for screen readers, punctuation right after, a tooltip says where to set them", async () => {
  const { context, page } = await open("/terms");
  const chip = page.getByRole("button", { name: "Registered address: to confirm" });
  assert.equal(await chip.textContent(), "Registered address");
  assert.match(await page.locator("#who").locator("xpath=../..").innerText(), /registered at Registered address\. Email/);
  await chip.focus();
  await page.getByText("Registered address: set in src/config/legal.ts").waitFor();
  // Table cells say only "To confirm".
  await context.close();
  const privacy = await open("/privacy");
  const cell = privacy.page.getByRole("button", { name: "Contact message retention: to confirm" });
  assert.equal(await cell.textContent(), "To confirm");
  await privacy.context.close();
});

test("tables come from config: processors marked 'Being chosen', every storage key listed", async () => {
  const { context, page } = await open("/privacy");
  const processors = page.locator("#processors").locator("xpath=../..").locator("tbody tr");
  assert.equal(await processors.count(), 4);
  assert.match(await processors.nth(2).innerText(), /Payment provider\s+Being chosen/);
  const storage = page.locator("#cookies").locator("xpath=../..").locator("tbody tr");
  assert.equal(await storage.count(), STORAGE.length);
  assert.match(await storage.first().innerText(), /rl_session\s+Cookie\s+Keeps you signed in\s+30 days/);
  assert.match(await page.locator("#collect").locator("xpath=../..").innerText(), /30 days after your last answer/);
  assert.match(await page.locator("#cookies").locator("xpath=../..").innerText(), /so there is no cookie banner\./);
  await context.close();
});

test("usage events: a native disclosure that swaps its label", async () => {
  const { context, page } = await open("/privacy");
  const details = page.locator(".lg-details");
  const summary = details.locator("summary");
  assert.equal((await summary.innerText()).trim(), "See the full list");
  assert.equal(await details.locator(".lg-events").isVisible(), false);
  await summary.click();
  assert.equal((await summary.innerText()).trim(), "Hide the list");
  assert.ok(await details.getByText("q1_answered").isVisible());
  await context.close();
});

test("anchors: arrival focuses the heading and flashes it; reduced motion keeps only the focus", async () => {
  const { context, page } = await open("/privacy#cookies");
  await page.waitForFunction(() => document.activeElement?.id === "cookies");
  // The browser focuses the target natively before our script runs, so wait for the highlight itself.
  await page.locator("#cookies[data-arrived]").waitFor();
  assert.match(await page.locator("#cookies").evaluate((h) => getComputedStyle(h).animationName), /tp-arrive/);
  await context.close();
  const calm = await open("/terms#refunds", { reducedMotion: "reduce" });
  await calm.page.waitForFunction(() => document.activeElement?.id === "refunds");
  assert.equal(await calm.page.locator("#refunds").evaluate((h) => getComputedStyle(h).animationName), "none");
  await calm.context.close();
});

test("copy link puts the anchor URL on the clipboard and says so", async () => {
  const { context, page } = await open("/terms");
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  await page.getByRole("button", { name: "Copy link to Refunds" }).click();
  await page.getByText("Link copied", { exact: true }).first().waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${BASE}/terms#refunds`);
  await context.close();
});

test("phone: the contents sheet, and tables as stacked cards with labels", async () => {
  const { context, page } = await open("/privacy", { viewport: { width: 375, height: 812 } });
  assert.equal(await page.locator(".lg-table thead").first().evaluate((el) => el.getBoundingClientRect().height <= 1), true);
  const row = page.locator(".lg-table tbody tr").first();
  assert.equal(await row.evaluate((el) => getComputedStyle(el).display), "block");
  assert.equal(await row.locator("td").first().evaluate((el) => getComputedStyle(el, "::before").content), '"Why"');
  await page.getByRole("button", { name: /Contents/ }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Your rights" }).click();
  await page.waitForFunction(() => document.activeElement?.id === "rights");
  await context.close();
});

test("200% zoom and narrow phones: nothing scrolls sideways", async () => {
  for (const path of ["/privacy", "/terms"]) {
    for (const viewport of [{ width: 720, height: 450 }, { width: 320, height: 640 }]) {
      const { context, page } = await open(path, { viewport });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${viewport.width}`);
      await context.close();
    }
  }
});

test("print: no contents, clouds, copy buttons or banner; external links show their address", async () => {
  const { context, page } = await open("/privacy");
  await page.emulateMedia({ media: "print" });
  for (const selector of [".tp-aside", ".tp-clouds", ".tp-copylink", ".lg-draft"]) {
    assert.equal(await page.locator(selector).first().evaluate((el) => getComputedStyle(el).display), "none", selector);
  }
  const after = await page.evaluate(() => {
    const link = Object.assign(document.createElement("a"), { href: "https://example.com/x", textContent: "x" });
    document.querySelector(".tp-prose").append(link);
    return getComputedStyle(link, "::after").content;
  });
  assert.match(after, /https:\/\/example\.com\/x/);
  assert.match(await page.locator(".tp-updated").textContent(), /Last updated/);
  await context.close();
});

test("terms say what they must, and never promise a pass or a renewal", async () => {
  const { context, page } = await open("/terms");
  const text = await page.locator("main").innerText();
  assert.match(text, /not affiliated with Salesforce/);
  assert.match(text, /never promise you will pass/);
  assert.doesNotMatch(text, /guarantee|pass guaranteed|auto-renew|subscription renews/i);
  await context.close();
});

test("the site footer links to both pages at every width, and its year follows the date", async () => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date("2031-06-01T12:00:00Z"));
    await page.goto(`${BASE}/exams/b2c-commerce-developer`, { waitUntil: "load" });
    const footer = page.locator("footer.footer");
    await footer.getByText("© 2031 Readyline").waitFor();
    for (const [name, href] of [["Privacy", "/privacy"], ["Terms", "/terms"]]) {
      const link = footer.getByRole("link", { name, exact: true });
      assert.equal(await link.getAttribute("href"), href);
      const { x, width: wide } = await link.boundingBox();
      assert.ok(x >= 0 && x + wide <= width, `${name} fits at ${width}`);
    }
    const boxes = await footer.locator(".footer-main > *").evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect()).map(({ x, y, right, bottom }) => ({ x, y, right, bottom })));
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
      assert.ok(a.right <= b.x + 1 || b.right <= a.x + 1 || a.bottom <= b.y + 1 || b.bottom <= a.y + 1, `footer parts overlap at ${width}`);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `no sideways scroll at ${width}`);
    if (process.env.SHOTS) await footer.screenshot({ path: `${process.env.SHOTS}/footer-${width}.png` });
    await context.close();
  }
});

test("site-wide: no pre-ticked boxes, no 'by visiting' banner, no cookie banner", async () => {
  // The initial HTML, as the server sends it.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of ["/", "/privacy", "/terms", "/pricing", "/method", "/exams"]) {
    await page.goto(`${BASE}${path}`, { waitUntil: "load" });
    // The landing page's "What do I do today?" demo shows one study task done; it asks for no consent.
    const ticked = await page.locator('input[type="checkbox"][checked]').evaluateAll((boxes) => boxes.filter((box) => !box.closest(".home-task")).length);
    assert.equal(ticked, 0, path);
    const html = await page.content();
    assert.doesNotMatch(html, /by visiting this site/i, path);
    assert.doesNotMatch(html, /accept (all )?cookies|cookie-banner|cookieconsent/i, path);
  }
  await context.close();
});

test("axe: no serious or critical issues on either page", async () => {
  for (const path of ["/privacy", "/terms"]) {
    const { context, page } = await open(path);
    await page.addScriptTag({ path: AXE });
    const violations = await page.evaluate(async () =>
      (await window.axe.run(document)).violations.filter(({ impact }) => impact === "serious" || impact === "critical").map((v) => `${v.id}: ${v.nodes.length}`),
    );
    assert.deepEqual(violations, [], path);
    await context.close();
  }
});
