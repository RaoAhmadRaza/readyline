// End-to-end checks for the end of a practice set (screen 20). Needs a running dev site, because the sample sets
// and the sign-in links are dev-only, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/practice-done.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "/exams/b2c-commerce-developer";
const DESKTOP = { width: 1440, height: 900 };
const SECRETS = /every developer sets up this file|upload settings for your code|only the German site loads|correctOptionIds|decidingWords/;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** A browser signed in as a new learner, so no two tests share a set. */
async function newLearner(options = {}) {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce", ...options });
  context.setDefaultTimeout(20_000);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `done-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}
const setUrl = (set) => `${BASE}${EXAM}/practice/${set}`;
const doneUrl = (set) => `${setUrl(set)}/done`;
const api = (set) => `${BASE}/api/practice/${set}`;
const button = (page, name) => page.getByRole("button", { name });
const title = (page, text) => page.getByRole("heading", { level: 1, name: text, exact: true }).waitFor();
const rows = (page) => page.locator(".practice-done-row");

async function open(set, options) {
  const context = await newLearner(options);
  const page = await context.newPage();
  await page.goto(doneUrl(set));
  await page.locator(".practice-done-title[tabindex]").waitFor(); // the loading outline has a title too
  return { page, context };
}

describe("the end of a practice set", { concurrency: 2 }, () => {
  it("the sentence, the score, what moved, what comes back and one next step", async () => {
    const { page, context } = await open("sample-done");
    await title(page, "14 of 20. You keep missing cartridge paths.");
    assert.equal(await page.locator(".practice-done-now").evaluate((node) => getComputedStyle(node).getPropertyValue("--practice-done-score")), "14");
    assert.match((await page.locator(".practice-done-moved").innerText()).replace(/\s+/g, " "), /Setup 57% → ?(to )?61% Up 4 points\./);
    await page.getByText("6 questions come back tomorrow.").waitFor();
    assert.equal(await page.locator(".practice-done-button").count(), 1);
    const next = page.getByRole("link", { name: "Read: Cartridge paths", exact: true });
    assert.equal(await next.getAttribute("href"), `${EXAM}/guide/setup#cartridge-paths`);
    assert.equal(await page.getByRole("link", { name: "Practise again" }).getAttribute("href"), `${EXAM}/practice?section=setup&size=20`);
    assert.equal(await page.title(), "End of set · Practice · Readyline", "no score in the tab");
    await context.close();
  });

  it("a finished set of the plan ticks its task in My plan", async () => {
    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce" });
    context.setDefaultTimeout(20_000);
    const page = await context.newPage();
    // The sample learner's plan asks for 20 Setup questions today, and this sample is such a set.
    await page.goto(`${BASE}/dev/sign-in?next=${EXAM}/my-plan`);
    assert.equal((await context.request.post(`${api("sample-done")}/finish`)).status(), 200);
    await page.reload();
    await page.locator(".my-plan-task[data-done]").filter({ hasText: "20 Setup questions" }).first().waitFor();
    await context.close();
  });

  it("finishing a set opens its end; Back and the old address never reopen it", async () => {
    const context = await newLearner({ reducedMotion: "no-preference" });
    const page = await context.newPage();
    await context.request.put(`${api("sample-exam")}/progress`, { data: { current: 20 } });
    await page.goto(`${BASE}${EXAM}/practice`);
    await page.goto(setUrl("sample-exam"));
    await page.locator(".practice-stage [data-option-id]").first().waitFor();
    await button(page, "Finish set").click();
    await title(page, "6 of 20. You keep missing cartridge paths.");
    await page.waitForFunction(() => document.activeElement?.matches(".practice-done-title"));
    await page.waitForFunction(() => !document.querySelector("[data-counting]"));
    await page.goBack();
    await page.waitForURL(`**${EXAM}/practice`);
    await page.goto(setUrl("sample-exam"));
    await page.waitForURL("**/practice/sample-exam/done");
    await context.close();
  });

  it("the score counts up on arrival, any key ends it, and a refresh doesn't repeat it", async () => {
    const context = await newLearner({ reducedMotion: "no-preference" });
    const page = await context.newPage();
    await context.request.put(`${api("sample-exam")}/progress`, { data: { current: 20 } });
    await page.goto(setUrl("sample-exam"));
    await page.locator(".practice-stage [data-option-id]").first().waitFor();
    // Pressed the moment the count begins, so it can't have ended by itself.
    const counted = page.evaluate(
      () =>
        new Promise((resolve) => {
          const look = () => {
            const lcd = document.querySelector(".practice-done-lcd[data-counting]");
            if (!lcd) return requestAnimationFrame(look);
            const start = performance.now();
            setTimeout(() => {
              document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
              const end = () => (lcd.hasAttribute("data-counting") ? requestAnimationFrame(end) : resolve(performance.now() - start));
              end();
            }, 50);
          };
          look();
        }),
    );
    await button(page, "Finish set").click();
    assert.ok((await counted) < 700, "a key ends the count early");
    await page.reload();
    await page.locator("p.practice-done-lcd").waitFor(); // the loading outline has a span
    assert.equal(await page.locator("[data-counting]").count(), 0);
    await context.close();
  });

  it("stopped early: Continue goes back to the set, and its end is up to date afterwards", async () => {
    const { page, context } = await open("sample-review");
    await title(page, "You answered 2 of 6.");
    assert.equal(await page.locator(".practice-done-lcd").count(), 0);
    assert.equal(await rows(page).count(), 2);
    await page.getByRole("link", { name: "Continue", exact: true }).click();
    for (let n = 3; n <= 6; n++) {
      await page.waitForFunction((start) => document.title.startsWith(start), `Question ${n} of 6`);
      await button(page, "I don't know").click();
      await button(page, n === 6 ? "Finish set →" : "Next question →").first().click();
    }
    await title(page, "6 reviews done. 2 moved on, 4 come back tomorrow.");
    assert.equal(await page.locator(".practice-done-lcd").count(), 0, "reviews have no score");
    assert.equal(await page.getByRole("link", { name: "Practise again" }).count(), 0);
    await context.close();
  });

  it("the learner's look is added once, by the layout", async () => {
    const { page, context } = await open("sample-done");
    assert.equal(await page.locator("[data-look]").count(), 1);
    await context.close();
  });

  it("stopped early and offline: Continue stays on the page and says why", async () => {
    const { page, context } = await open("sample-review");
    const link = page.getByRole("link", { name: "Continue", exact: true });
    await context.setOffline(true);
    await page.getByText("Connect to continue this set.").waitFor();
    assert.equal(await link.getAttribute("aria-disabled"), "true");
    await link.click({ force: true });
    await page.waitForTimeout(500);
    assert.equal(page.url(), doneUrl("sample-review"));
    await context.setOffline(false);
    await page.getByText("Connect to continue this set.").waitFor({ state: "hidden" });
    await link.click();
    await page.waitForURL(setUrl("sample-review"));
    await context.close();
  });

  it("exam style gives nothing away before its end, then opens every explanation", async () => {
    const context = await newLearner();
    const early = await (await context.request.get(doneUrl("sample-exam"))).text();
    assert.match(early, /You answered 6 of 20\./);
    assert.doesNotMatch(early, SECRETS);
    assert.doesNotMatch(early, /Your answers/);
    await context.close();

    const { page, context: other } = await open("sample-done-exam");
    await rows(page).nth(15).click();
    const card = page.getByRole("region", { name: "Question 16, left blank" });
    assert.match(await card.locator(".qc-verdict").innerText(), /^You left this blank\. The right answer is C\./);
    assert.equal(await card.locator(".qc-reason").count(), 4);
    await other.close();
  });

  it("filters, and a row that opens read only", async () => {
    const { page, context } = await open("sample-done");
    await context.request.put(`${api("sample-done")}/progress`, { data: { saves: { q_b2c_0145: true } } });
    await page.reload();
    const counts = { "All 20": 20, "Wrong 6": 6, "Flagged 2": 2, "Saved 5": 5 };
    for (const [name, count] of Object.entries(counts)) {
      await button(page, name).click();
      assert.equal(await rows(page).count(), count, name);
      assert.equal(await button(page, name).getAttribute("aria-pressed"), "true");
    }
    await button(page, "Wrong 6").click();
    const row = rows(page).first();
    assert.match(await row.innerText(), /Wrong · Cartridge paths/, "a word, not only a colour");
    await row.click();
    assert.equal(await row.getAttribute("aria-expanded"), "true");
    const card = page.getByRole("region", { name: "Question 1, wrong" });
    assert.equal(await card.locator(".qc-verdict").innerText(), "Not quite. The right answer is B.");
    assert.equal(await card.locator(".qc-primary:visible").count(), 0, "no Check and no Next");
    await card.locator("[data-option-id]").nth(1).click({ force: true });
    await page.keyboard.press("3");
    assert.equal(await card.locator("[data-option-id]").first().getAttribute("aria-label"), "A, dw.json, wrong, trap, your answer");
    await row.click();
    assert.equal(await card.count(), 0);
    await context.close();
  });

  it("a filter with nothing in it says so", async () => {
    const { page, context } = await open("sample-done-right");
    await title(page, "20 of 20. Nothing comes back from this set.");
    await button(page, "Wrong 0").click();
    await page.getByText("Nothing wrong here.").waitFor();
    await button(page, "Saved 0").click();
    await page.getByText("No saved questions in this set.").waitFor();
    await context.close();
  });

  it("too few answers: a line instead of the bar", async () => {
    const { page, context } = await open("sample-done-few");
    await page.getByText("Answer a few more Setup questions to see a strength.").waitFor();
    assert.equal(await page.locator(".practice-done-bar").count(), 0);
    await context.close();
  });

  it("answers still on this device: waiting, then a second try, then the result", async () => {
    const { page, context } = await open("sample");
    await page.evaluate(() => localStorage.setItem("rl:practice:sample", JSON.stringify({ unsent: { current: 7 }, check: { n: 7, selected: ["o3"], dontKnow: false } })));
    await page.route("**/api/practice/**", (route) => route.fulfill({ status: 503, body: "{}" }));
    await page.reload();
    await title(page, "Some answers are waiting to be checked.");
    await page.getByText("We couldn't send them. They are safe on this device.").waitFor();
    assert.equal(await rows(page).count(), 0);
    await page.unroute("**/api/practice/**");
    await button(page, "Try again").click();
    await title(page, "You answered 7 of 20.");
    assert.equal(await rows(page).count(), 7);
    await page.getByText("1 question comes back tomorrow.").waitFor();
    await context.close();
  });

  it("offline: the answers go by themselves when the connection returns", async () => {
    const { page, context } = await open("sample");
    await page.evaluate(() => localStorage.setItem("rl:practice:sample", JSON.stringify({ unsent: {}, check: { n: 7, selected: ["o2"], dontKnow: false } })));
    await page.route("**/api/practice/**", (route) => route.abort());
    await page.reload();
    await title(page, "Some answers are waiting to be checked.");
    await context.setOffline(true);
    await page.getByText("You're offline", { exact: false }).first().waitFor();
    assert.equal(await button(page, "Try again").count(), 0, "trying again can't help offline");
    await page.unroute("**/api/practice/**");
    await context.setOffline(false);
    await title(page, "You answered 7 of 20.");
    await context.close();
  });

  it("offline, the page still filters and opens every row", async () => {
    const { page, context } = await open("sample-done");
    await rows(page).first().waitFor();
    await context.setOffline(true);
    await button(page, "Flagged 2").click();
    await rows(page).last().click();
    await page.getByRole("region", { name: "Question 3, wrong" }).locator(".qc-verdict").waitFor();
    await context.close();
  });

  it("slow: an outline first; failed: the answers are safe, and Try again", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    await page.goto(doneUrl("sample-done-slow"), { waitUntil: "commit" });
    await page.getByText("Counting your answers…").waitFor();
    await title(page, "14 of 20. You keep missing cartridge paths.");
    await page.goto(doneUrl("sample-done-failed"));
    await title(page, "We have your answers.");
    await button(page, "Try again").click();
    await title(page, "14 of 20. You keep missing cartridge paths.");
    await context.close();
  });

  it("not signed in: the login page; an unknown set, or one of another exam: not found", async () => {
    const guest = await browser.newContext();
    const sent = await guest.request.get(doneUrl("sample-done"), { maxRedirects: 0 });
    assert.ok([303, 307].includes(sent.status()));
    assert.match(sent.headers().location, /\/login/);
    await guest.close();
    const context = await newLearner();
    assert.equal((await context.request.get(doneUrl("nothing-here"))).status(), 404);
    assert.equal((await context.request.get(`${BASE}/exams/agentforce-sales-consultant/practice/sample-done/done`)).status(), 404);
    await context.close();
  });

  it("by keyboard: the next step, the filters, then the rows", async () => {
    const { page, context } = await open("sample-done");
    await page.locator(".practice-done-button").focus();
    await page.keyboard.press("Tab");
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    assert.equal(await button(page, "Saved 0").getAttribute("aria-pressed"), "true");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    assert.equal(await rows(page).first().getAttribute("aria-expanded"), "true");
    await context.close();
  });

  for (const [name, width] of [["phone", 375], ["small phone, or 200% zoom on a laptop", 320], ["tablet", 768], ["desktop", 1440]]) {
    it(`${name}, ${width} px: nothing overflows, targets are big enough, and axe finds nothing`, async () => {
      const { page, context } = await open("sample-done", { viewport: { width, height: 800 } });
      for (const n of [0, 1, 2, 3]) await rows(page).nth(n).click();
      await page.locator(".qc-verdict").nth(3).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
      const small = await page.locator(".practice-done-in :is(.practice-done-button, .practice-done-show, .practice-done-row, .practice-done-again)").evaluateAll((all) => all.filter((node) => node.getBoundingClientRect().height < 44).length);
      assert.equal(small, 0);
      await page.addScriptTag({ path: AXE });
      const { violations } = await page.evaluate(() => window.axe.run("main", { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }));
      assert.deepEqual(violations.map(({ id, nodes }) => [id, nodes[0].html.slice(0, 160)]), []);
      await context.close();
    });
  }

  it("Report works from an open row", async () => {
    const { page, context } = await open("sample-done");
    await rows(page).nth(2).click();
    await button(page, "Report this question").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("typo", { exact: false }).first().click();
    const answered = page.waitForResponse("**/api/reports");
    await dialog.getByRole("button", { name: /^Send/ }).click();
    const response = await answered;
    assert.equal(response.status(), 201);
    assert.deepEqual([response.request().postDataJSON().context, response.request().postDataJSON().ref], ["practice", "#B2C-0145"]);
    await context.close();
  });
});
