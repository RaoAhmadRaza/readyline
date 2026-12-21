// End-to-end checks for question 1 (keyboard, answer leak, offline retry, slow check, reduced motion, axe).
// Not part of `npm test`: it needs a running site and Playwright, which the project does not install.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/question-card.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const URL = `${process.env.BASE_URL ?? "http://localhost:3000"}/exams/b2c-commerce-developer`;
// Field names are only data in HTML, the RSC payload and JSON (the JS bundles name them as code); answer text is data anywhere.
const FIELD_LEAKS = ["correctOptionIds", '"reasons"', '"verdict"'];
const TEXT_LEAKS = ["Set per site under", "Build and dependency config only"];

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: "load" });
  // Wait for hydration: the keyboard listener is in place once a key press selects something.
  await page.waitForFunction(() => document.querySelector(".qc-card [data-option-id]"));
  await page.waitForTimeout(500);
  return { context, page };
}

const option = (page, n) => page.locator("[data-option-id]").nth(n);

test("no answer data in the HTML or any response before checking", async () => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const bodies = [];
  page.on("response", async (response) => {
    const type = response.headers()["content-type"] ?? "";
    if (!/html|json|text|javascript|x-component/.test(type)) return;
    bodies.push({ isCode: type.includes("javascript"), text: await response.text().catch(() => "") });
  });
  await page.goto(URL, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  bodies.push({ isCode: false, text: await page.content() });
  for (const leak of TEXT_LEAKS) assert.ok(!bodies.some(({ text }) => text.includes(leak)), `found "${leak}" before checking`);
  for (const leak of FIELD_LEAKS) {
    assert.ok(!bodies.some(({ isCode, text }) => !isCode && text.includes(leak)), `found ${leak} before checking`);
  }
  await context.close();
});

test("keyboard only: 3 selects, X rules out, Enter checks, focus moves to the verdict, Enter goes on", async () => {
  const { context, page } = await open();
  await page.keyboard.press("3");
  assert.equal(await option(page, 2).getAttribute("aria-checked"), "true");
  await page.keyboard.press("x");
  assert.equal(await page.getByRole("button", { name: "Rule out C" }).getAttribute("aria-pressed"), "true");
  await page.keyboard.press("2");
  assert.equal(await option(page, 1).getAttribute("aria-checked"), "true");
  await page.keyboard.press("Enter");
  await page.locator(".qc-verdict").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.className), "qc-verdict");
  assert.equal(await page.locator(".qc-verdict").textContent(), "Correct.");
  assert.equal(await option(page, 1).getAttribute("aria-label"), "B, Business Manager site settings, correct, your answer");
  await page.keyboard.press("1"); // locked after the check
  assert.equal(await option(page, 0).getAttribute("aria-checked"), "false");
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/check$/);
  await context.close();
});

test("keys do nothing while typing in a text field", async () => {
  const { context, page } = await open();
  await page.evaluate(() => document.body.append(Object.assign(document.createElement("input"), { id: "probe" })));
  await page.focus("#probe");
  await page.keyboard.type("2x");
  await page.keyboard.press("Enter");
  assert.equal(await option(page, 1).getAttribute("aria-checked"), "false");
  assert.equal(await page.locator(".qc-verdict").count(), 0);
  await context.close();
});

test("Check is disabled but focusable until an answer is chosen", async () => {
  const { context, page } = await open();
  const check = page.getByRole("button", { name: "Check answer" });
  assert.equal(await check.getAttribute("aria-disabled"), "true");
  await check.focus();
  assert.equal(await check.evaluate((el) => el === document.activeElement), true);
  await check.click({ force: true });
  assert.equal(await page.locator(".qc-verdict").count(), 0);
  await context.close();
});

test("offline: the selection is kept, an error shows, and the check retries once when back online", async () => {
  const { context, page } = await open();
  await option(page, 2).click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByText("Couldn't check your answer. Check your connection.").waitFor();
  assert.equal(await option(page, 2).getAttribute("aria-checked"), "true");
  await context.setOffline(false);
  await page.locator(".qc-verdict").waitFor({ timeout: 5000 });
  assert.equal(await page.locator(".qc-verdict").textContent(), "Not quite. The right answer is B.");
  await context.close();
});

test("a check slower than 3 s shows 'Still checking…'", async () => {
  const { context, page } = await open();
  await page.route("**/api/questions/*/check", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3600));
    await route.continue();
  });
  await option(page, 0).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByText("Still checking…").waitFor({ timeout: 3500 });
  await page.locator(".qc-verdict").waitFor();
  await context.close();
});

test("reduced motion: nothing transitions or animates", async () => {
  const { context, page } = await open({ reducedMotion: "reduce" });
  await option(page, 1).click();
  const timing = await option(page, 1).evaluate((el) => {
    const row = getComputedStyle(el.parentElement);
    return row.transitionDuration + "|" + row.animationName;
  });
  assert.match(timing, /^0s(, 0s)*\|none$/);
  await context.close();
});

test("axe: no serious or critical violations before and after checking", async () => {
  const { context, page } = await open();
  const scan = async () => {
    await page.addScriptTag({ path: AXE });
    const { violations } = await page.evaluate(() => window.axe.run(document.querySelector("#question-1")));
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`);
  };
  assert.deepEqual(await scan(), []);
  await option(page, 2).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.locator(".qc-verdict").waitFor();
  await page.waitForTimeout(400);
  assert.deepEqual(await scan(), []);
  await context.close();
});
