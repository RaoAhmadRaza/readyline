// End-to-end checks for the question card's mock parts (title, Flag, page arrows, page buttons, no section name).
// Not part of `npm test`: it needs a development server (/dev/question-card is a 404 in production) and Playwright.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/question-card-mock.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const URL = `${process.env.BASE_URL ?? "http://localhost:3000"}/dev/question-card`;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open(cell = ".pg-mock", viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.route("**/exams/**", (route) => route.abort()); // the playground embeds a whole exam page; not needed here
  await page.goto(URL, { waitUntil: "load" });
  const card = page.locator(`${cell} .qc-card`);
  await card.waitFor();
  await page.waitForTimeout(500); // hydration
  return { context, page, card, option: (n) => card.locator("[data-option-id]").nth(n), turn: page.locator(`${cell} output`) };
}

const checked = (card) => card.locator("[data-option-id]").evaluateAll((rows) => rows.map((row) => row.getAttribute("aria-checked") === "true"));

test("the title is a real heading, and a missing section leaves nothing behind", async () => {
  const { context, card } = await open();
  assert.equal(await card.getByRole("heading", { level: 2, name: "Question 23 of 60" }).count(), 1);
  assert.equal(await card.locator(".qc-section").count(), 0);
  await context.close();
});

test("Flag: the button and the F key both toggle it; F is ignored while typing", async () => {
  const { context, page, card, option } = await open();
  const flag = card.locator(".qc-flag");
  const state = async () => [await flag.innerText(), await flag.getAttribute("aria-pressed")];
  assert.deepEqual(await state(), ["Flagged", "true"]);
  await flag.click();
  assert.deepEqual(await state(), ["Flag", "false"]);
  await option(0).focus();
  await page.keyboard.press("f");
  assert.deepEqual(await state(), ["Flagged", "true"]);
  await page.keyboard.press("Shift+F");
  assert.deepEqual(await state(), ["Flag", "false"]);
  await card.evaluate((el) => el.append(Object.assign(document.createElement("input"), { id: "probe" })));
  await page.focus("#probe");
  await page.keyboard.press("f");
  assert.deepEqual(await state(), ["Flag", "false"]);
  assert.deepEqual(await checked(card), [true, false, false, false], "flagging never touches the answer");
  await context.close();
});

test("read only: Flag, F and the number keys change nothing", async () => {
  const { context, page, card, option } = await open(".pg-mock-locked");
  const flag = card.locator(".qc-flag");
  assert.equal(await flag.getAttribute("aria-disabled"), "true");
  await flag.click({ force: true });
  await option(0).focus();
  await page.keyboard.press("f");
  await page.keyboard.press("2");
  assert.equal(await flag.innerText(), "Flagged");
  assert.deepEqual(await checked(card), [true, false, false, false]);
  await context.close();
});

test("left and right reach the page, cancelled, without moving or changing the answer", async () => {
  const { context, page, card, option, turn } = await open();
  await page.evaluate(() => {
    window.__arrows = [];
    window.addEventListener("keydown", (event) => window.__arrows.push([event.key, event.defaultPrevented]));
  });
  await option(0).focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await turn.innerText(), "next");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await turn.innerText(), "previous");
  assert.deepEqual(await page.evaluate(() => window.__arrows), [["ArrowRight", true], ["ArrowLeft", true]]);
  assert.equal(await option(0).evaluate((el) => el === document.activeElement), true, "focus stays");
  // Base UI picks the next option that gets focus after an arrow; ours must not count as one.
  await option(2).focus();
  assert.deepEqual(await checked(card), [true, false, false, false]);
  await context.close();
});

test("up, down and the number keys still work", async () => {
  const { context, page, card, option } = await open();
  await option(0).focus();
  await page.keyboard.press("ArrowDown");
  assert.deepEqual(await checked(card), [false, true, false, false]);
  await page.keyboard.press("ArrowUp");
  assert.deepEqual(await checked(card), [true, false, false, false]);
  await page.keyboard.press("4");
  assert.deepEqual(await checked(card), [false, false, false, true]);
  await context.close();
});

test("without pageArrowKeys, left and right still move between options; without onFlagChange there is no Flag", async () => {
  const { context, page } = await open();
  const plain = page.locator(".qc-card").first();
  assert.equal(await page.locator('.qc-card[data-context="mock"]').first().locator(".qc-flag").count(), 0);
  await plain.locator("[data-option-id]").first().focus();
  await page.keyboard.press("ArrowRight");
  assert.deepEqual(await checked(plain), [false, true, false, false]);
  await context.close();
});

test("desktop: Report is a word without an icon; Previous sits left and Next right", async () => {
  const { context, card, turn } = await open();
  const report = card.getByRole("button", { name: "Report this question" });
  assert.equal(await report.innerText(), "Report");
  assert.equal(await report.locator("svg").count(), 0);
  const [previous, next] = [card.getByRole("button", { name: "Previous" }), card.getByRole("button", { name: "Next" })];
  assert.ok((await previous.boundingBox()).x < (await next.boundingBox()).x);
  await next.click();
  assert.equal(await turn.innerText(), "next");
  await context.close();
});

test("the title is Cabinet Grotesk Extrabold", async () => {
  const { context, card } = await open();
  const [family, weight] = await card.locator(".qc-heading").evaluate((el) => [getComputedStyle(el).fontFamily, getComputedStyle(el).fontWeight]);
  assert.match(family, /^"?cabinet\b/);
  assert.equal(weight, "800");
  await context.close();
});

test("1024 px: the title stays on one line in the mock's narrow card, clear of the code, Report and Flag", async () => {
  const { context, page, card } = await open(".pg-mock", { width: 1024, height: 900 });
  // 576px is the card beside the question grid; at 480px the controls no longer fit and move below.
  for (const [width, rows] of [[576, 1], [480, 2]]) {
    await page.locator(".pg-mock").evaluate((el, px) => (el.style.width = `${px}px`), width);
    const [title, ...controls] = await Promise.all([".qc-heading", ".qc-ref", ".qc-report", ".qc-flag"].map((selector) => card.locator(selector).boundingBox()));
    assert.ok(title.height < 35, `one line at ${width}`);
    for (const box of controls) {
      const isClear = box.x >= title.x + title.width || box.y >= title.y + title.height;
      assert.ok(isClear, `no overlap at ${width}`);
      assert.equal(box.y >= title.y + title.height, rows === 2, `rows at ${width}`);
    }
  }
  await context.close();
});

test("phone: title and Flag, then the code and Report as a word; no page buttons, nothing wider than the screen", async () => {
  const { context, card } = await open(".pg-mock", { width: 360, height: 780 });
  const box = (selector) => card.locator(selector).boundingBox();
  const [title, flag, ref, report] = await Promise.all([".qc-heading", ".qc-flag", ".qc-ref", ".qc-report"].map(box));
  const middle = ({ y, height }) => y + height / 2;
  assert.ok(Math.abs(middle(title) - middle(flag)) < 4 && title.x < flag.x, "row 1");
  assert.ok(Math.abs(middle(ref) - middle(report)) < 4 && ref.x < report.x, "row 2");
  assert.ok(ref.y >= flag.y + flag.height, "row 2 is below row 1");
  assert.ok(title.height < 30, "the title stays on one line");
  // The rows look slim, but each control keeps a 44px tap area: Flag's reaches up, the second row's reaches down.
  await card.locator(".qc-meta").evaluate((el) => el.scrollIntoView({ block: "center" }));
  const hit = (selector, y) =>
    card.locator(selector).evaluate((el, dy) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(left + width / 2, dy < 0 ? top + dy : top + height + dy));
    }, y);
  assert.ok(await hit(".qc-flag", -11), "Flag's tap area");
  assert.ok(await hit(".qc-ref", 11), "the code's tap area");
  assert.ok(await hit(".qc-report", 11), "Report's tap area");
  assert.equal(await card.locator(".qc-report").innerText(), "Report");
  assert.equal(await card.locator(".qc-report svg").count(), 0);
  assert.equal(await card.getByRole("button", { name: /Previous|Next/ }).count(), 0);
  assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth), "the card fits");
  await context.close();
});

test("axe: no serious or critical violations in the mock card", async () => {
  const { context, page } = await open();
  await page.addScriptTag({ path: AXE });
  const { violations } = await page.evaluate(() => window.axe.run(document.querySelector(".pg-mock .qc-card")));
  assert.deepEqual(violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, help }) => `${id}: ${help}`), []);
  await context.close();
});
