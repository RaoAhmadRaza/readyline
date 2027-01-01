// End-to-end checks for /pricing. Needs a running site and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/pricing.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PRICING = `${BASE}/pricing`;
const B2C = "B2C Commerce Developer";
const AFS = "Agentforce Sales Consultant";
// The layout's JetBrains Mono can swap in after first paint and widen mono text slightly (horizontal only).
const MAX_CLS = 0.002;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function newContext({ storage = {}, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 940 }, ...options });
  context.setDefaultTimeout(20_000);
  await context.addInitScript((items) => {
    if (!sessionStorage.getItem("seeded")) {
      for (const [key, value] of Object.entries(items)) localStorage.setItem(key, value);
      sessionStorage.setItem("seeded", "1");
    }
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  }, storage);
  return context;
}

async function open(context) {
  const page = await context.newPage();
  await page.goto(PRICING, { waitUntil: "load" });
  await page.waitForTimeout(500);
  return page;
}

const fullSlot = (page) => page.locator('[data-plan="full"] .pricing-action');
const fullButton = (page) => fullSlot(page).locator("button");
/** An exam that can be ticked. One that is owned or not open is plain text. */
const exam = (page, name) => page.getByRole("checkbox", { name: new RegExp(name) });
const still = (page, name) => page.locator(".pricing-exam[data-still]").filter({ hasText: name });
/** Signed in, as far as the page can tell, with this answer from the server. */
async function newOwner(access, options) {
  const context = await newContext(options);
  await context.addCookies([{ name: "rl_signed_in", value: "1", url: BASE }]);
  await context.route("**/api/me", (route) => (access ? route.fulfill({ json: { learner: {}, access } }) : route.fulfill({ status: 500, json: {} })));
  return context;
}

test("feature rows line up across the three cards at 1024, 1280 and 1440; Full is raised 16 px", async () => {
  for (const width of [1024, 1280, 1440]) {
    const context = await newContext({ viewport: { width, height: 1000 } });
    const page = await open(context);
    const tops = await page.$$eval(".pricing-card", (cards) =>
      cards.map((card) => [...card.querySelectorAll(".pricing-row")].map((row) => row.getBoundingClientRect().top)),
    );
    const [guest, free, full] = tops;
    assert.equal(guest.length, 9);
    guest.forEach((top, i) => {
      assert.ok(Math.abs(top - free[i]) < 0.5, `${width}px row ${i}: guest ${top}, free ${free[i]}`);
      assert.ok(Math.abs(top - 16 - full[i]) < 0.5, `${width}px row ${i}: full ${full[i]} should be ${top - 16}`);
    });
    const border = await page.locator('[data-plan="full"]').evaluate((el) => getComputedStyle(el).borderTopColor);
    assert.equal(border, "rgb(3, 45, 96)");
    await context.close();
  }
});

test("ticking an exam puts it in the cart with its own price, and the button shows the total", async () => {
  const context = await newContext();
  const page = await open(context);
  const cart = () => page.evaluate(() => JSON.parse(localStorage.getItem("readyline:cart") ?? "[]"));
  assert.equal(await fullSlot(page).innerText(), "Tick an exam to add it to your cart");
  assert.equal(await exam(page, B2C).locator(".pricing-exam-price").innerText(), "$24");
  await exam(page, B2C).click();
  assert.equal(await exam(page, B2C).getAttribute("aria-checked"), "true");
  assert.equal(await fullButton(page).innerText(), "View cart · $24");
  assert.deepEqual(await cart(), ["b2c-commerce-developer"]);
  await page.keyboard.press("Space");
  assert.equal(await fullButton(page).count(), 0);
  assert.deepEqual(await cart(), []);
  await page.keyboard.press("Space");
  await fullButton(page).click();
  await page.locator("dialog.cart-drawer[open]").waitFor();
  await context.close();
});

test("the cart's Checkout button has its mint style and opens the checkout", async () => {
  const context = await newContext();
  const page = await open(context);
  await exam(page, B2C).click();
  await fullButton(page).click();
  const checkout = page.getByRole("link", { name: "Checkout", exact: true });
  await checkout.waitFor();
  const style = await checkout.evaluate((el) => {
    const { backgroundColor, color, borderRadius } = getComputedStyle(el);
    return { backgroundColor, color, borderRadius };
  });
  assert.deepEqual(style, { backgroundColor: "rgb(166, 233, 197)", color: "rgb(3, 45, 96)", borderRadius: "999px" });
  await checkout.click();
  await page.waitForURL("**/checkout");
  await context.close();
});

test("a saved cart is ticked, and an exam that isn't open can't be", async () => {
  const context = await newContext({ storage: { "readyline:cart": JSON.stringify(["b2c-commerce-developer"]) } });
  const page = await open(context);
  assert.equal(await exam(page, B2C).getAttribute("aria-checked"), "true");
  assert.equal(await fullButton(page).innerText(), "View cart · $24");
  assert.equal(await exam(page, AFS).count(), 0);
  assert.match(await still(page, AFS).innerText(), /Coming soon$/);
  assert.ok((await page.evaluate(() => window.__cls)) < MAX_CLS);
  await context.close();
});

test("signed in: access until a date for a bought exam, and the free account line, with no shift", async () => {
  const context = await newOwner({ "b2c-commerce-developer": "2027-12-21" });
  const page = await open(context);
  await page.getByText("Access until 21 Dec 2027").waitFor();
  assert.match(await still(page, B2C).innerText(), /Access until 21 Dec 2027$/);
  assert.equal(await fullSlot(page).getByRole("link", { name: "Go to home" }).getAttribute("href"), "/home");
  assert.equal((await fullSlot(page).getByRole("link").boundingBox()).height, 52);
  assert.equal(await page.getByText("You have a free account ✓").isVisible(), true);
  assert.equal(await page.getByRole("button", { name: "Create free account" }).count(), 0);
  assert.ok((await page.evaluate(() => window.__cls)) < MAX_CLS);
  await context.close();
});

test("guests never ask who they are; a login that ended, or a server error, still lets you buy", async () => {
  const guest = await newContext();
  const asked = [];
  guest.on("request", (request) => request.url().endsWith("/api/me") && asked.push(request));
  const page = await open(guest);
  assert.equal(asked.length, 0);
  // A leftover hint without a login: the server says 401, and the hint goes.
  await guest.addCookies([{ name: "rl_signed_in", value: "1", url: BASE }]);
  await page.reload();
  await page.waitForFunction(() => !document.cookie.includes("rl_signed_in=1"));
  assert.equal(asked.length, 1);
  assert.equal(await exam(page, B2C).count(), 1);
  await guest.close();
  const failing = await newOwner(null);
  assert.equal(await exam(await open(failing), B2C).count(), 1);
  await failing.close();
});

test("the email dialog sends a real link, and a wrong address or a failure says so", async () => {
  const context = await newContext();
  const page = await open(context);
  await page.getByRole("button", { name: "Create free account" }).click();
  const send = page.getByRole("button", { name: "Email me a sign-in link" });
  await send.click();
  await page.getByText("That email doesn’t look right.").waitFor();
  await page.getByLabel("Email").fill(`pricing-${randomUUID()}@example.com`);
  await page.route("**/api/auth/email-link", (route) => route.fulfill({ status: 502, json: { error: "send_failed" } }));
  await send.click();
  await page.getByText("We couldn’t send the email. Try again in a minute.").waitFor();
  await page.unroute("**/api/auth/email-link");
  let devLink; // on a development server only
  await page.route("**/api/auth/email-link", async (route) => {
    const response = await route.fetch();
    assert.equal(response.status(), 202);
    ({ devLink } = await response.json());
    await route.fulfill({ response });
  });
  await send.click();
  await page.getByRole("dialog", { name: "Check your email." }).waitFor();
  await page.getByText(/^We sent a link to p\*\*\*@example\.com\. It works once, for 1 hour\.$/).waitFor();
  assert.equal(await page.getByRole("button", { name: /^Send again in \d+ s$/ }).getAttribute("aria-disabled"), "true");
  await page.getByRole("button", { name: "Use a different email" }).click();
  await page.getByLabel("Email").waitFor();
  if (devLink) {
    await page.goto(devLink);
    await page.waitForURL("**/start");
    await page.goto(PRICING);
    await page.getByText("You have a free account ✓").waitFor();
  }
  await context.close();
});

test("'Create free account' opens the email dialog and gives focus back on close", async () => {
  const context = await newContext();
  const page = await open(context);
  const trigger = page.getByRole("button", { name: "Create free account" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Create your free account" });
  await dialog.waitFor();
  assert.equal(await dialog.locator('input[type="email"]').count(), 1);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await trigger.evaluate((el) => el === document.activeElement), true);
  await context.close();
});

test("phone: Full first, compact cards, a 'Compare all' table that fits", async () => {
  const context = await newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await open(context);
  const order = await page.$$eval(".pricing-card", (cards) =>
    cards.toSorted((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((card) => card.dataset.plan),
  );
  assert.deepEqual(order, ["full", "free", "guest"]);
  assert.equal(await page.locator(".pricing-dl").first().isVisible(), false);
  assert.equal(await page.locator('[data-plan="full"] .pricing-keys li').count(), 3);
  const table = page.locator(".pricing-table");
  assert.equal(await table.locator("caption").textContent(), "What each option includes");
  assert.equal(await table.locator('th[scope="row"]').count(), 9);
  assert.deepEqual(await table.locator('thead th[scope="col"]').allTextContents(), ["Feature", "Guest", "Free", "Full"]);
  const fits = await page.locator(".pricing-table-wrap").evaluate((el) => el.scrollWidth <= el.clientWidth);
  assert.equal(fits, true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await context.close();
});

test("FAQ: first answer open, and FAQPage data with the same text", async () => {
  const context = await newContext();
  const page = await open(context);
  const triggers = page.locator(".pricing-faq-trigger");
  assert.equal(await triggers.count(), 6);
  assert.equal(await triggers.first().getAttribute("aria-expanded"), "true");
  assert.equal(await triggers.nth(1).getAttribute("aria-expanded"), "false");
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  assert.equal(data["@context"], "https://schema.org");
  assert.equal(data["@type"], "FAQPage");
  const questions = await triggers.allTextContents();
  const answers = await page.locator(".pricing-faq-panel p").allTextContents();
  assert.deepEqual(
    data.mainEntity.map(({ "@type": type, name, acceptedAnswer }) => [type, name, acceptedAnswer["@type"], acceptedAnswer.text]),
    questions.map((q, i) => ["Question", q.trim(), "Answer", answers[i]]),
  );
  await triggers.nth(1).click();
  await page.getByText("No. You pay once for an exam").waitFor();
  await context.close();
});

test("no dark patterns, no Product markup, indexable", async () => {
  const context = await newContext();
  const page = await open(context);
  const text = await page.locator("main").innerText();
  for (const pattern of [/\bwas \$/i, /most popular/i, /best value/i, /per month|\/\s?mo\b|monthly/i, /sale ends|ends in|countdown|hurry|only \d+ left/i]) {
    assert.doesNotMatch(text, pattern);
  }
  assert.equal(await page.locator("main s, main del, main strike").count(), 0);
  assert.equal(await page.locator('main [role="checkbox"][aria-checked="true"]').count(), 0, "nothing is ticked for you");
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  assert.equal(scripts.length, 1);
  assert.doesNotMatch(scripts[0], /"Product"|"Offer"|aggregateRating/);
  assert.equal(await page.locator('meta[name="robots"]').count(), 0);
  assert.equal(await page.title(), "Pricing: pay once per exam, 12 months, no renewal | Readyline");
  assert.match(await page.locator('link[rel="canonical"]').getAttribute("href"), /\/pricing$/);
  assert.equal(await page.locator("h1").count(), 1);
  await context.close();
});

test("axe: no serious or critical violations, with the dialog open too", async () => {
  const context = await newContext();
  const page = await open(context);
  await page.addScriptTag({ path: AXE });
  const scan = async (selector) => {
    const { violations } = await page.evaluate((s) => window.axe.run(document.querySelector(s)), selector);
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
  };
  assert.deepEqual(await scan(".pricing-page"), []);
  await page.getByRole("button", { name: "Create free account" }).click();
  // Contrast is measured on the settled dialog, not mid-fade.
  await page.locator(".pricing-dialog").evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  assert.deepEqual(await scan(".pricing-dialog"), []);
  await context.close();
});

test("every exam row keeps its words inside at 768 px and on a phone", async () => {
  for (const width of [768, 375, 320]) {
    const context = await newOwner({ "b2c-commerce-developer": "2027-12-21" }, { viewport: { width, height: 1000 } });
    const page = await open(context);
    await page.getByText("Access until 21 Dec 2027").waitFor();
    const rows = await page.$$eval(".pricing-exam", (all) => all.map((row) => row.scrollWidth <= row.clientWidth + 1));
    assert.deepEqual(rows, [true, true], `${width}px`);
    const inside = await page.$$eval(".pricing-card", (cards) =>
      cards.every((card) => [...card.querySelectorAll("*")].every((el) => el.getBoundingClientRect().right <= card.getBoundingClientRect().right + 1)),
    );
    assert.equal(inside, true, `${width}px: something sticks out of its card`);
    await context.close();
  }
});
