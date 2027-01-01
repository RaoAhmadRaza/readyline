// End-to-end checks for My plan (screen 22). Needs a running dev site, because the samples and the sign-in links
// exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/my-plan.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PATH = "/exams/b2c-commerce-developer/my-plan";
const PHONE = { viewport: { width: 375, height: 812 } };
const SAMPLES = ["missed", "no-date", "free", "last-days", "exam-day", "passed", "no-plan", "tight", "late"];

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function logIn(context, email) {
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
}
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
/** The server sends the page before React listens to it. */
const ready = (page) =>
  until(
    () => page.locator(".my-plan").evaluate((main) => [...main.querySelectorAll("button, input, a")].every((element) => Object.keys(element).some((key) => key.startsWith("__reactProps")))),
    "the page never got its scripts",
  );
async function go(page, sample) {
  await page.goto(`${BASE}${PATH}${sample ? `?sample=${sample}` : ""}`);
  await ready(page);
}
/** Each test has a sample learner of its own. */
async function open(sample, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  await logIn(context, `paid-${randomUUID().slice(0, 13)}@example.com`);
  const page = await context.newPage();
  await go(page, sample);
  return { context, page };
}
const button = (page, name) => page.getByRole("button", { name, exact: true });
const dialog = (page) => page.getByRole("dialog");
const box = (page, topic) => page.getByRole("checkbox", { name: `I've read ${topic}` });
const title = (page) => page.getByRole("heading", { level: 1 });
const isFocused = (locator) => locator.evaluate((element) => element === document.activeElement);
/** The page's own save, once the server has answered. */
const saved = (page) => page.waitForResponse((response) => response.url().endsWith("/api/my-plan") && response.ok());

describe("what the page says", () => {
  it("the sample learner: summary, seven days, later weeks, done and the change card", async () => {
    const { context, page } = await open();
    assert.equal(await title(page).innerText(), "10 days to go. Setup is next.");
    assert.deepEqual(await page.locator(".my-plan h2 .pp-h2, .my-plan h2.pp-h2").allInnerTexts(), ["This week", "Later weeks", "Done", "Change my plan"]);
    assert.equal(await page.locator(".pp-day").count(), 7);
    const today = await page.locator(".pp-day[data-today]").innerText();
    for (const text of ["Thu 14", "Today", "6 questions", "20 Setup questions", "Cartridge paths"]) assert.ok(today.includes(text), text);
    await page.locator("summary").first().click();
    await page.getByText(/^Reviews · \d+ questions?$/).first().waitFor();
    await page.locator("summary").last().click();
    await page.getByText("Moved to Saturday").waitFor();
    await page.getByText("Mock 1 · 46 of 60").waitFor();
    await context.close();
  });

  it("each task opens the right place", async () => {
    const { context, page } = await open();
    const hrefs = await page.locator(".my-plan-words").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    assert.match(hrefs[0], /\/reviews$/);
    assert.match(hrefs[1], /practice.*setup.*20/);
    assert.match(hrefs[2], /\/guide\/.*#cartridge-paths$/);
    assert.equal(hrefs.filter((href) => /\/mocks$/.test(href)).length, 2);
    await page.locator(".my-plan-words").nth(2).click();
    await page.waitForURL(/#cartridge-paths$/);
    await context.close();
  });

  it("missed days: one line that stays closed, and the focus moves to the title", async () => {
    const { context, page } = await open("missed");
    const line = page.getByText("We moved Thursday's work to Saturday.");
    await line.waitFor();
    await button(page, "Close this message").click();
    await until(() => isFocused(title(page)), "the focus is on the title");
    await go(page, "missed");
    assert.equal(await line.count(), 0);
    await context.close();
  });

  it("the other states", async () => {
    const { context, page } = await open("free");
    await page.getByText("With full access to B2C Commerce Developer: every practice question and 3 mocks.").waitFor();
    assert.match(await page.getByRole("link", { name: "See full access" }).getAttribute("href"), /^\/checkout\?exam=b2c/);
    assert.equal(await page.locator(".my-plan").getByText(/^Mock \d$/).count(), 0);
    await go(page, "last-days");
    assert.equal(await title(page).innerText(), "2 days to go. Nothing new now.");
    await go(page, "exam-day");
    assert.equal(await title(page).innerText(), "Your exam is today.");
    assert.equal(await page.locator(".pp-week-range").innerText(), "24 Jan");
    await go(page, "passed");
    assert.match(await page.getByRole("link", { name: "Tell us how it went" }).getAttribute("href"), /\/exam-day$/);
    assert.equal(await button(page, "Change study days").count(), 0);
    await go(page, "no-plan");
    assert.equal(await page.getByRole("link", { name: "Make my plan" }).getAttribute("href"), "/start?exam=b2c-commerce-developer");
    await context.close();
  });

  it("asks for a login", async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${BASE}${PATH}`);
    await page.waitForURL(/\/login\?.*my-plan/);
    await context.close();
  });
});

describe("ticks", () => {
  it("reading is ticked at once and is still ticked after a reload; the rest can't be pressed", async () => {
    const { context, page } = await open();
    assert.equal(await page.getByRole("checkbox").count(), 3, "Cartridge paths, Controllers and routes, Code versions");
    const [answer] = await Promise.all([saved(page), box(page, "Cartridge paths").check()]);
    assert.deepEqual(await answer.json(), { saved: true });
    await go(page);
    assert.ok(await box(page, "Cartridge paths").isChecked());
    await Promise.all([saved(page), box(page, "Cartridge paths").uncheck()]);
    await go(page);
    assert.equal(await box(page, "Cartridge paths").isChecked(), false);
    await context.close();
  });

  it("a tick that can't be saved comes back, and Try again saves it", async () => {
    const { context, page } = await open("fails");
    await box(page, "Cartridge paths").click();
    await page.getByText("Couldn't save.").waitFor();
    assert.equal(await box(page, "Cartridge paths").isChecked(), false);
    await Promise.all([saved(page), button(page, "Try again").click()]);
    assert.ok(await box(page, "Cartridge paths").isChecked());
    assert.equal(await page.getByText("Couldn't save.").count(), 0);
    await context.close();
  });

  it("offline, a tick is kept and sent later", async () => {
    const { context, page } = await open();
    await context.setOffline(true);
    await box(page, "Cartridge paths").click();
    await page.getByText("Your ticks are kept and sent when you're back.").waitFor();
    assert.ok(await box(page, "Cartridge paths").isChecked());
    assert.equal(await title(page).isVisible(), true, "the plan stays readable");
    assert.match(await page.evaluate(() => localStorage.getItem("rl:plan-ticks:b2c-commerce-developer")), /2027-01-14\/2/);
    await Promise.all([saved(page), context.setOffline(false)]);
    await until(() => page.evaluate(() => localStorage.getItem("rl:plan-ticks:b2c-commerce-developer") === null), "nothing waits any more");
    await go(page);
    assert.ok(await box(page, "Cartridge paths").isChecked());
    await context.close();
  });

  it("a tick kept on the device is sent on the next visit", async () => {
    const { context, page } = await open();
    await page.route("**/api/my-plan", (route) => route.abort());
    await box(page, "Cartridge paths").click();
    await until(() => page.evaluate(() => localStorage.getItem("rl:plan-ticks:b2c-commerce-developer") !== null), "it is kept");
    // The first page never gets through, so only the next visit can send it.
    const next = await context.newPage();
    await Promise.all([saved(next), next.goto(`${BASE}${PATH}`)]);
    await until(() => box(next, "Cartridge paths").isChecked(), "the box is ticked");
    await go(next);
    assert.ok(await box(next, "Cartridge paths").isChecked());
    await context.close();
  });
});

describe("changing the plan", () => {
  it("the dialog says what moves; Keep changes nothing, Save does", async () => {
    const { context, page } = await open();
    await Promise.all([saved(page), box(page, "Cartridge paths").check()]);
    await button(page, "Change exam date").click();
    await dialog(page).locator('input[type="date"]').fill("2027-01-31");
    await dialog(page).getByText(/^Mock 2 moves from/).waitFor();
    await button(page, "Keep my plan").click();
    await dialog(page).waitFor({ state: "hidden" });
    await until(() => isFocused(button(page, "Change exam date")), "the focus goes back");
    assert.equal(await title(page).innerText(), "10 days to go. Setup is next.");
    await button(page, "Change exam date").click();
    await dialog(page).locator('input[type="date"]').fill("2027-01-31");
    await button(page, "Save changes").click();
    await until(async () => (await title(page).innerText()) === "17 days to go. Setup is next.", "the new date");
    assert.ok(await box(page, "Cartridge paths").isChecked(), "today's tick stays");
    await page.getByRole("status").filter({ hasText: "Plan updated." }).waitFor({ state: "attached" });
    await context.close();
  });

  it("study days without room for a mock bring the time check, which opens them again", async () => {
    const { context, page } = await open();
    await button(page, "Change study days").click();
    await button(page, "Weekends off").click();
    await button(page, "Save changes").click();
    await page.getByText(/^Full mocks need 105 minutes in one sitting\./).waitFor();
    await button(page, "Change my times").click();
    await dialog(page).waitFor();
    await context.close();
  });

  it("time too short: both choices", async () => {
    for (const [name, words] of [["Keep my date, focus on the biggest sections", /^10 days to go/], ["Move my exam to 14 Feb", /^31 days to go/]]) {
      const { context, page } = await open("tight");
      await button(page, name).click();
      await until(async () => words.test(await title(page).innerText()) && (await page.locator(".pp-check-wrap[data-open]").count()) === 0, name);
      await go(page, "tight");
      assert.equal(await button(page, name).count(), 0, "it stays that way");
      await context.close();
    }
  });

  it("no exam date yet: adding one", async () => {
    const { context, page } = await open("no-date");
    assert.equal(await title(page).innerText(), "Working towards 25 February.");
    await button(page, "Add my exam date").click();
    assert.equal(await dialog(page).getByRole("checkbox").isChecked(), false, "a date can be typed right away");
    await button(page, "Save changes").click();
    assert.equal(await dialog(page).locator('input[type="date"]').getAttribute("aria-invalid"), "true", "an empty date is refused");
    await dialog(page).locator('input[type="date"]').fill("2027-02-07");
    await button(page, "Save changes").click();
    await until(async () => (await title(page).innerText()).startsWith("24 days to go."), "the date is there");
    await context.close();
  });
});

describe("every size, keyboard and screen readers", () => {
  it("nothing leaves the screen from 320 to 1440 px, at any text size", async () => {
    const { context, page } = await open();
    for (const zoom of [1, 1.2]) {
      for (const sample of [null, "missed", "tight", "no-date", "passed"]) {
        await go(page, sample);
        for (const summary of await page.locator("summary").all()) await summary.click();
        await page.evaluate((zoom) => (document.documentElement.style.zoom = zoom), zoom);
        for (const width of [320, 375, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          const out = await page.evaluate(() => [...document.querySelectorAll(".my-plan *")].filter((e) => e.checkVisibility() && !e.closest(".sr-only, .my-plan-status, .pp-days, [inert]")).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className || e.tagName));
          assert.deepEqual(out, [], `${zoom} ${sample} ${width}`);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${zoom} ${sample} ${width} scrolls sideways`);
          const cut = await page.evaluate(() => [...document.querySelectorAll(".pp-day, .pp-fact, .my-plan-words")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.innerText));
          assert.deepEqual(cut, [], `${zoom} ${sample} ${width} words are cut off`);
          const covered = await page.evaluate(() => [...document.querySelectorAll(".pp-day[data-today]")].filter((day) => { const text = document.createRange(); text.selectNodeContents(day.querySelector(".pp-day-date")); return text.getBoundingClientRect().right > day.querySelector(".pp-today").getBoundingClientRect().left; }).length);
          assert.equal(covered, 0, `${zoom} ${sample} ${width} "Today" covers the date`);
        }
      }
    }
    await context.close();
  });

  it("on phones the hours a week stay on one line", async () => {
    const { context, page } = await open();
    await go(page, null);
    for (const width of [320, 360, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 800 });
      const bottoms = await page.locator(".pp-fact").nth(1).locator(".pp-lcd-part").evaluateAll((parts) => parts.map((e) => Math.round(e.getBoundingClientRect().bottom)));
      assert.equal(bottoms.length, 2);
      assert.equal(bottoms[0], bottoms[1], `${width}`);
    }
    await context.close();
  });

  it("works with the keyboard only", async () => {
    const { context, page } = await open(undefined, PHONE);
    await box(page, "Cartridge paths").focus();
    await Promise.all([saved(page), page.keyboard.press("Space")]);
    assert.ok(await box(page, "Cartridge paths").isChecked());
    assert.ok(await isFocused(box(page, "Cartridge paths")), "the focus stays on the box");
    await page.locator("summary").first().focus();
    await page.keyboard.press("Enter");
    await page.getByText(/^Reviews · \d+ questions?$/).first().waitFor();
    await button(page, "Change exam date").focus();
    await page.keyboard.press("Enter");
    await dialog(page).waitFor();
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
    await until(() => isFocused(button(page, "Change exam date")), "the focus goes back");
    await context.close();
  });

  it("targets are at least 44 px tall on phones", async () => {
    const { context, page } = await open(undefined, { ...PHONE, hasTouch: true });
    for (const summary of await page.locator("summary").all()) await summary.click();
    const small = await page.evaluate(() => [...document.querySelectorAll(".my-plan button, .my-plan a, .my-plan label, .my-plan summary")].filter((e) => e.checkVisibility()).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${e.innerText} ${e.getBoundingClientRect().height}`));
    assert.deepEqual(small, []);
    await context.close();
  });

  it("text is 13 px or larger", async () => {
    const { context, page } = await open(undefined, PHONE);
    const small = await page.evaluate(() => [...document.querySelectorAll(".my-plan *")].filter((e) => e.checkVisibility() && [...e.childNodes].some((node) => node.nodeType === 3 && node.data.trim())).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.innerText));
    assert.deepEqual(small, []);
    await context.close();
  });

  it("stays still with reduced motion", async () => {
    const { context, page } = await open("missed", { reducedMotion: "reduce" });
    await page.getByRole("checkbox").first().click();
    await button(page, "Close this message").click();
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await context.close();
  });

  it("axe finds nothing, and nothing goes to the console", async () => {
    const { context, page } = await open(undefined, PHONE);
    const problems = [];
    page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
    page.on("pageerror", (error) => problems.push(String(error)));
    for (const sample of [null, ...SAMPLES]) {
      await go(page, sample);
      for (const summary of await page.locator("summary").all()) await summary.click();
      await page.addScriptTag({ path: AXE });
      const found = await page.evaluate(async () => (await window.axe.run(".my-plan")).violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 160)}`));
      assert.deepEqual(found, [], sample ?? "paid");
    }
    assert.deepEqual(problems, []);
    await context.close();
  });
});
