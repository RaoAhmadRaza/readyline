// End-to-end checks for reviews, mistakes and saved questions (screen 21). Needs a running dev site, because the sample
// states and the sign-in links are dev-only, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/reviews.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "/exams/b2c-commerce-developer";
const REVIEWS = `${BASE}${EXAM}/reviews`;
const DESKTOP = { width: 1440, height: 900 };

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** A browser signed in as a new learner, so no two tests share a list. */
async function newLearner(options = {}) {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce", ...options });
  context.setDefaultTimeout(20_000);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `reviews-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}
const button = (page, name) => page.getByRole("button", { name, exact: typeof name === "string" });
const tab = (page, name) => page.getByRole("tab", { name, exact: true });
const title = (page, text) => page.getByRole("heading", { level: 1, name: text, exact: true }).waitFor();
const rows = (page) => page.locator(".reviews-row");
const savedRows = (page) => page.locator(".reviews-saved-list > li");
const isSelected = async (page, name) => (await tab(page, name).getAttribute("aria-selected")) === "true";

async function open(sample, query = "", options) {
  const context = await newLearner(options);
  const page = await context.newPage();
  await page.goto(`${REVIEWS}?sample=${sample}${query}`);
  await page.locator(".reviews-tabs").waitFor();
  // Without `?sample=`, later visits keep this list.
  return { page, context };
}

describe("reviews, mistakes and saved questions", { concurrency: 2 }, () => {
  it("due today: how many, how long, one start, how it works and the days ahead", async () => {
    const { page, context } = await open("day");
    await title(page, "6 reviews due today.");
    await page.getByText("About 9 minutes, from all sections.").waitFor();
    assert.equal(await page.locator(".reviews-main .reviews-button").count(), 1);
    assert.deepEqual(await page.locator(".reviews-days li b").allInnerTexts(), ["3", "5", "0", "1", "0", "0", "2"]);
    await page.getByText("7 days later, then it leaves your list").waitFor();
    assert.equal(await page.title(), "Reviews | Readyline");
    await context.close();
  });

  it("the other days: nothing due, missed days, and a new learner", async () => {
    const { page, context } = await open("none-due");
    await title(page, "Nothing due today.");
    await page.getByText("Next: 3 on Friday.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Practise something new" }).getAttribute("href"), `${EXAM}/practice`);

    await page.goto(`${REVIEWS}?sample=missed`);
    await title(page, "9 reviews are waiting.");
    await button(page, "Start all 9").waitFor();
    await button(page, "Start with 5").waitFor();
    assert.doesNotMatch(await page.locator("main").innerText(), /overdue|streak/i);

    await page.goto(`${REVIEWS}?sample=new`);
    await title(page, "Nothing due today.");
    assert.equal(await page.locator(".reviews-days").count(), 0);
    await tab(page, "All mistakes 0").click();
    await title(page, "Questions you miss will collect here.");
    await tab(page, "Saved 0").click();
    await title(page, "Press Save on any question to keep it here.");
    await context.close();
  });

  /** Answers the six reviews of a started set, up to its last page. */
  async function answerAll(page) {
    for (let n = 1; n <= 6; n++) {
      await page.waitForFunction((start) => document.title.startsWith(start), `Question ${n} of 6`);
      await button(page, "I don't know").click();
      await button(page, n === 6 ? "Finish set →" : "Next question →").first().click();
    }
    await title(page, "6 reviews done. All come back tomorrow.");
  }

  for (const width of [375, 768, 1440]) {
    it(`a whole session at ${width} px: start, answer, its end, and back to a list that has moved on`, async () => {
      const { page, context } = await open("day", "", { viewport: { width, height: 800 } });
      await page.goto(REVIEWS);
      await button(page, "Start reviews").dblclick();
      await page.waitForURL(`**${EXAM}/practice/*`);
      await answerAll(page);
      await page.goto(REVIEWS);
      await title(page, "Nothing due today.");
      await page.getByText("Next: 9 on Friday.").waitFor();
      await tab(page, "All mistakes 17").waitFor();
      await context.close();
    });
  }

  it("finishing today's reviews ticks them in My plan", async () => {
    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce" });
    context.setDefaultTimeout(20_000);
    const page = await context.newPage();
    await page.goto(`${BASE}/dev/sign-in?next=${EXAM}/reviews`);
    // Another sample first, so this one starts afresh.
    await page.goto(`${REVIEWS}?sample=new`);
    await page.goto(`${REVIEWS}?sample=day`);
    await button(page, "Start reviews").click();
    await page.waitForURL(`**${EXAM}/practice/*`);
    await answerAll(page);
    await page.goto(`${BASE}${EXAM}/my-plan`);
    await page.locator(".my-plan-task[data-done]").filter({ hasText: "Reviews" }).first().waitFor();
    await context.close();
  });

  it("Back from a started set: the button works again, and an unanswered review is still due", async () => {
    const { page, context } = await open("day");
    await page.goto(REVIEWS);
    await button(page, "Start reviews").click();
    await page.waitForURL(`**${EXAM}/practice/*`);
    await page.waitForFunction(() => document.title.startsWith("Question 1 of 6"));
    await page.goBack();
    await title(page, "6 reviews due today.");
    assert.equal(await button(page, "Start reviews").getAttribute("aria-busy"), null);
    await button(page, "Start reviews").click();
    await page.waitForURL(`**${EXAM}/practice/*`);
    await context.close();
  });

  it("a page left open: what is already done isn't started again", async () => {
    const { page, context } = await open("day");
    await page.goto(REVIEWS);
    await page.route("**/api/reviews/*/start", (route) => route.fulfill({ status: 409, json: {} }));
    await button(page, "Start reviews").click();
    await page.getByText("This list has changed. It's up to date now.").waitFor();
    await page.unroute("**/api/reviews/*/start");
    await page.route("**/api/reviews/*/start", (route) => route.fulfill({ status: 503, json: {} }));
    await button(page, "Start reviews").click();
    await page.getByText("We couldn't start your reviews. Try again.").waitFor();
    assert.equal(await button(page, "Start reviews").getAttribute("aria-busy"), null);
    await context.close();
  });

  it("tabs: arrow keys, the address, a refresh and a link", async () => {
    const { page, context } = await open("day");
    await tab(page, "Due today 6").focus();
    await page.keyboard.press("ArrowRight");
    await title(page, "17 questions you still get wrong");
    assert.equal(new URL(page.url()).searchParams.get("tab"), "mistakes");
    await page.reload();
    await title(page, "17 questions you still get wrong");
    assert.ok(await isSelected(page, "All mistakes 17"));
    await page.keyboard.press("Tab");
    await tab(page, "All mistakes 17").focus();
    await page.keyboard.press("End");
    await title(page, "3 saved questions");
    await page.keyboard.press("Home");
    await title(page, "6 reviews due today.");
    assert.equal(new URL(page.url()).searchParams.get("tab"), null);
    await page.goto(`${REVIEWS}?tab=nothing`);
    assert.ok(await isSelected(page, "Due today 6"));
    await context.close();
  });

  it("all mistakes: filter by section, then practise them", async () => {
    const { page, context } = await open("day", "&tab=mistakes");
    await page.getByText("23 cleared so far.").waitFor();
    await page.getByText("10 at a time").waitFor();
    assert.equal(await rows(page).count(), 17);
    await page.getByLabel("Section").selectOption({ label: "Setup" });
    assert.equal(await rows(page).count(), 4);
    assert.equal(await page.getByText("10 at a time").count(), 0);
    assert.equal(await rows(page).getByRole("button").count(), 0, "a mistake isn't opened here: the answer would spoil its review");
    await button(page, "Practise these").click();
    await page.waitForURL(`**${EXAM}/practice/*`);
    await page.waitForFunction(() => document.title.startsWith("Question 1 of 4"));
    await context.close();
  });

  it("no answer reaches the browser on the first two tabs of a learner with nothing saved", async () => {
    const { context } = await open("day");
    for (const id of ["q_b2c_0142", "q_b2c_0145", "q_b2c_0311"]) {
      await context.request.put(`${BASE}/api/reviews/b2c-commerce-developer/saved`, { data: { id, savedAt: null } });
    }
    const html = await (await context.request.get(`${REVIEWS}?tab=mistakes`)).text();
    assert.match(html, /17 questions you still get wrong/);
    assert.doesNotMatch(html, /correctOptionIds|decidingWords|every developer sets up this file|only the German site loads/);
    await context.close();
  });

  it("saved: a row opens its explanation, read only", async () => {
    const { page, context } = await open("day", "&tab=saved");
    const row = savedRows(page).first().locator(".reviews-open");
    await row.click();
    assert.equal(await row.getAttribute("aria-expanded"), "true");
    const card = page.getByRole("region", { name: "Explanation" });
    assert.equal(await card.locator(".qc-verdict").innerText(), "The right answer is C.");
    assert.equal(await card.locator(".qc-reason").count(), 4);
    assert.equal(await card.locator(".qc-primary:visible").count(), 0, "no Check and no Next");
    await button(page, "Report this question").click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await row.click();
    assert.equal(await card.count(), 0);
    await row.locator("svg").click(); // the arrow sits at the end of the row, and still belongs to the button
    await card.waitFor();
    await context.close();
  });

  it("remove, then Undo from the keyboard; the saved list on the server follows", async () => {
    const { page, context } = await open("day", "&tab=saved");
    await page.goto(`${REVIEWS}?tab=saved`);
    const row = savedRows(page).first();
    await row.locator(".reviews-remove").focus();
    const removed = page.waitForResponse("**/saved");
    await page.keyboard.press("Enter");
    await title(page, "2 saved questions");
    await tab(page, "Saved 2").waitFor();
    await row.getByText("Removed.", { exact: true }).waitFor();
    assert.equal((await removed).status(), 200);
    assert.ok(await row.locator(".reviews-remove").evaluate((node) => node === document.activeElement), "Undo keeps the focus");
    const undone = page.waitForResponse("**/saved");
    await page.keyboard.press("Enter");
    await title(page, "3 saved questions");
    assert.equal((await undone).status(), 200);
    await page.reload();
    await title(page, "3 saved questions");
    assert.match(await savedRows(page).first().innerText(), /server\.append/, "back in its old place");
    await context.close();
  });

  it("a removed row leaves after ten seconds, and the focus goes to the next one", async () => {
    const { page, context } = await open("day", "&tab=saved");
    await page.goto(`${REVIEWS}?tab=saved`);
    const next = await savedRows(page).nth(1).locator(".reviews-text").innerText();
    await savedRows(page).first().locator(".reviews-remove").click();
    await page.waitForFunction(() => document.querySelectorAll(".reviews-saved-list > li").length === 2);
    await page.waitForFunction(() => document.activeElement?.matches(".reviews-remove"));
    assert.ok((await page.evaluate(() => document.activeElement.textContent)).includes(next.slice(0, 40)));
    await page.reload();
    await title(page, "2 saved questions");
    await context.close();
  });

  it("the server refuses a removal: the question comes back and says so", async () => {
    const { page, context } = await open("day", "&tab=saved");
    await page.route("**/api/reviews/*/saved", (route) => route.fulfill({ status: 400, json: {} }));
    await savedRows(page).first().locator(".reviews-remove").click();
    await page.getByText("We couldn't remove it. Try again.").waitFor();
    await title(page, "3 saved questions");
    await context.close();
  });

  it("offline: the lists still open, starts say why they wait, and a removal is sent on return", async () => {
    const { page, context } = await open("day");
    await page.goto(REVIEWS);
    await context.setOffline(true);
    await page.getByText("Connect to start your reviews.").waitFor();
    assert.equal(await button(page, "Start reviews").getAttribute("aria-disabled"), "true");
    await button(page, "Start reviews").click({ force: true });
    assert.equal(page.url(), REVIEWS);
    await tab(page, "All mistakes 17").click();
    await page.getByText("Connect to practise these.").waitFor();
    await tab(page, "Saved 3").click();
    await savedRows(page).nth(1).locator(".reviews-remove").click();
    await title(page, "2 saved questions");
    const sent = page.waitForResponse("**/saved");
    await context.setOffline(false);
    assert.equal((await sent).status(), 200);
    await page.goto(`${REVIEWS}?tab=saved`);
    await title(page, "2 saved questions");
    await context.close();
  });

  it("slow: an outline first; failed: nothing is lost, and Try again", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    await page.goto(`${REVIEWS}?sample=slow`, { waitUntil: "commit" });
    await page.getByText("Loading your reviews").waitFor({ state: "attached" });
    await title(page, "6 reviews due today.");
    await page.goto(`${REVIEWS}?sample=failed`);
    await title(page, "We couldn't load your reviews.");
    await button(page, "Try again").click();
    await title(page, "6 reviews due today.");
    await context.close();
  });

  it("not signed in: the login page; an unknown exam: not found; bad requests: refused", async () => {
    const guest = await browser.newContext();
    const sent = await guest.request.get(REVIEWS, { maxRedirects: 0 });
    assert.ok([303, 307].includes(sent.status()));
    assert.match(sent.headers().location, /\/login/);
    const api = `${BASE}/api/reviews/b2c-commerce-developer`;
    assert.equal((await guest.request.post(`${api}/start`, { data: { from: "due" } })).status(), 404);
    assert.equal((await guest.request.put(`${api}/saved`, { data: { id: "q_b2c_0142", savedAt: null } })).status(), 404);
    await guest.close();
    const context = await newLearner();
    assert.equal((await context.request.get(`${BASE}/exams/nothing-here/reviews`)).status(), 404);
    assert.equal((await context.request.post(`${api}/start`, { data: { from: "elsewhere" } })).status(), 400);
    assert.equal((await context.request.post(`${api}/start`, { data: { from: "due", limit: -1 } })).status(), 400);
    assert.equal((await context.request.put(`${api}/saved`, { data: { id: "q_b2c_0142", savedAt: "yesterday" } })).status(), 400);
    await context.close();
  });

  for (const [name, width] of [["phone", 375], ["small phone, or 200% zoom on a laptop", 320], ["tablet", 768], ["desktop", 1440]]) {
    it(`${name}, ${width} px: nothing overflows, targets are big enough, and axe finds nothing`, async () => {
      const { page, context } = await open("day", "", { viewport: { width, height: 800 } });
      for (const state of ["day", "day&tab=mistakes", "day&tab=saved", "missed", "new&tab=saved"]) {
        await page.goto(`${REVIEWS}?sample=${state}`);
        await page.locator(".reviews-panel h1").waitFor();
        if (state === "day&tab=saved") {
          await page.locator("button.reviews-open").first().click();
          await page.locator(".qc-verdict").waitFor();
          await savedRows(page).last().locator(".reviews-remove").click();
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, state);
        const small = await page.locator(".reviews-in :is(.reviews-tab, .reviews-button, .reviews-open, .reviews-remove, select)").evaluateAll((all) => all.filter((node) => node.getBoundingClientRect().height < 44).length);
        assert.equal(small, 0, state);
        await page.addScriptTag({ path: AXE });
        const { violations } = await page.evaluate(() => window.axe.run("main", { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }));
        assert.deepEqual(violations.map(({ id, nodes }) => [id, nodes[0].html.slice(0, 160)]), [], state);
      }
      await context.close();
    });
  }
});
