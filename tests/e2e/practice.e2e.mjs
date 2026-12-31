// End-to-end checks for the practice question (screen 19). Needs a running dev site, because the sample sets
// and the sign-in links are dev-only, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/practice.e2e.mjs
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
const PHONE = { width: 375, height: 812 };
const SECRETS = /correct|reasons|verdict|trap|deciding|comesBack|upload settings/i;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** A browser signed in as a new learner, so no two tests share a set. */
async function newLearner(options = {}) {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce", ...options });
  context.setDefaultTimeout(20_000);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `practice-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}

const option = (page, n) => page.locator(".practice-stage [data-option-id]").nth(n);
const isReady = (page) => option(page, 0).waitFor();
const api = (set) => `${BASE}/api/practice/${set}`;

async function open({ set = "sample", context, ...options } = {}) {
  const owner = context ?? (await newLearner(options));
  const page = await owner.newPage();
  await page.goto(`${BASE}${EXAM}/practice/${set}`);
  await isReady(page);
  return { page, context: owner };
}
const button = (page, name) => page.getByRole("button", { name, exact: true });
const verdict = (page) => page.locator(".practice-stage .qc-verdict");
async function checkWith(page, n) {
  await option(page, n).click();
  await button(page, "Check answer").click();
  await verdict(page).waitFor();
}
const waitForNumber = (page, n) => page.waitForFunction((title) => document.title.startsWith(title), `Question ${n} of `);
const session = async (page, set = "sample") => (await page.request.get(api(set))).json();
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
const focusIs = (page, selector) => page.waitForFunction((css) => document.activeElement?.matches(css), selector);

describe("practice", { concurrency: 2 }, () => {
  it("has the text size chosen on the Account page", async () => {
    const context = await newLearner();
    const sent = await context.request.put(`${BASE}/api/account/settings`, { data: { exam: "b2c-commerce-developer", textSize: "larger" } });
    assert.equal(sent.status(), 200);
    const { page } = await open({ context });
    await page.locator('[data-look="larger"]').first().waitFor({ state: "attached" });
    await context.close();
  });

  it("opens on 7 of 20, without the section name on the card", async () => {
    const { page, context } = await open();
    assert.equal(await page.locator(".practice-place").innerText().then((text) => text.replace(/\s+/g, " ")), "APPLICATION DEVELOPMENT · 7 OF 20");
    assert.equal(await page.locator(".qc-section").count(), 0);
    assert.equal(await page.locator("h1").innerText(), "Practice: Application development");
    assert.equal(await page.getByRole("progressbar").getAttribute("aria-valuetext"), "Question 7 of 20");
    assert.equal(await page.title(), "Question 7 of 20 · Practice · Readyline");
    assert.equal(await page.getByRole("button", { name: "Open menu" }).count(), 0);
    assert.equal(await page.locator(".qc-report svg").count(), 0, "Report is a word only");
    await context.close();
  });

  it("nothing about the answer reaches the browser before checking", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    const bodies = [];
    page.on("response", async (response) => response.url().includes("/api/practice/") && bodies.push(await response.text().catch(() => "")));
    await page.goto(`${BASE}${EXAM}/practice/sample`);
    await isReady(page);
    await until(() => bodies.length >= 3, "the set, this question and the next one were not loaded");
    await option(page, 2).click();
    for (const body of bodies) assert.doesNotMatch(body, SECRETS);
    const html = await page.content();
    assert.doesNotMatch(html, /every developer sets up this file|These words decide it/);
    await context.close();
  });

  it("a wrong answer: trap, deciding words, reasons, tomorrow, and no “Easy to mix up”", async () => {
    const { page, context } = await open();
    await checkWith(page, 2);
    assert.equal(await verdict(page).innerText(), "Not quite. The right answer is B.");
    await focusIs(page, ".qc-verdict");
    assert.equal(await page.locator(".qc-comes-back").innerText(), "This comes back tomorrow.");
    assert.equal(await page.locator("mark").innerText(), "cartridge path");
    assert.equal(await page.locator(".qc-decides-line").textContent(), "These words decide it: cartridge path.");
    assert.equal(await option(page, 0).getAttribute("aria-label"), "A, dw.json, wrong, trap");
    assert.equal(await option(page, 2).getAttribute("aria-label"), "C, package.json, wrong, your answer");
    assert.equal(await page.locator(".qc-option .qc-trap").count(), 1);
    assert.match(await page.locator(".qc-reason").first().innerText(), /dw\.json\s+Trap\s+— It looks right because every developer sets up this file/);
    assert.equal(await page.locator(".qc-reason").count(), 4);
    assert.equal(await page.locator(".qc-mixup").count(), 0);
    await context.close();
  });

  it("a right answer doesn't come back, and the trap still shows; choosing the trap names it too", async () => {
    const { page, context } = await open();
    await checkWith(page, 1);
    assert.equal(await verdict(page).innerText(), "Correct.");
    assert.equal(await page.locator(".qc-comes-back").count(), 0);
    assert.equal(await page.locator(".qc-option .qc-trap").count(), 1);
    const second = await open({ context, set: "sample-2" });
    await checkWith(second.page, 0);
    assert.equal(await option(second.page, 0).getAttribute("aria-label"), "A, dw.json, wrong, trap, your answer");
    assert.equal(await second.page.locator(".qc-option .qc-trap").count(), 1);
    await context.close();
  });

  it("goes through choose 2, the story and the code question by keyboard, with no gap where a trap isn't", async () => {
    const { page, context } = await open();
    await page.keyboard.press("3");
    await page.keyboard.press("Enter");
    await verdict(page).waitFor();
    await page.keyboard.press("Enter");
    await waitForNumber(page, 8);
    await focusIs(page, ".qc-text");
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal(await page.locator(".practice-page > [aria-live]").innerText(), "Question 8 of 20.");
    await page.keyboard.press("2");
    assert.match(await page.locator(".qc-choose").innerText(), /Choose 2 · 1 of 2 chosen/);
    await page.keyboard.press("4");
    await page.keyboard.press("Enter");
    await verdict(page).waitFor();
    assert.equal(await verdict(page).innerText(), "Correct. B and D are both needed.");
    assert.equal(await page.locator(".qc-trap, .qc-decides, .qc-decides-line").count(), 0);
    assert.equal(await page.locator(".qc-mixup").count(), 1, "questions without a trap keep “Easy to mix up”");
    await page.keyboard.press("Enter");
    await waitForNumber(page, 9);
    assert.match(await page.locator(".qc-text").innerText(), /^A fashion retailer runs two sites/);
    await page.keyboard.press("4");
    await page.keyboard.press("Enter");
    await verdict(page).waitFor();
    assert.equal(await verdict(page).innerText(), "Correct.");
    await page.keyboard.press("Enter");
    await waitForNumber(page, 10);
    assert.equal(await page.locator(".qc-code").count(), 1);
    await context.close();
  });

  it("F flags, S saves, X rules out, arrows move; holding a key does nothing more", async () => {
    const { page, context } = await open();
    await page.keyboard.press("f");
    await page.keyboard.press("s");
    await button(page, "Flagged").waitFor();
    await button(page, "Saved").waitFor();
    await page.keyboard.down("s");
    for (let i = 0; i < 4; i++) await page.keyboard.down("s"); // repeats
    await page.keyboard.up("s");
    await button(page, "Save").waitFor();
    await page.keyboard.press("s");
    await page.keyboard.press("1");
    await page.keyboard.press("ArrowDown");
    await focusIs(page, "[data-option-id='o2']");
    await page.keyboard.press("x");
    assert.equal(await page.locator(".qc-option[data-ruled-out]").count(), 1);
    await page.keyboard.press("3");
    await page.keyboard.down("Enter");
    for (let i = 0; i < 4; i++) await page.keyboard.down("Enter");
    await verdict(page).waitFor();
    for (let i = 0; i < 4; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    assert.match(await page.title(), /^Question 7 /, "a held Enter never skips the explanation");
    await until(async () => (await session(page)).flagged[0] === 7 && (await session(page)).saved[0] === "q_b2c_0142", "flag and save weren't stored");
    await page.reload();
    await button(page, "Flagged").waitFor();
    await button(page, "Saved").waitFor();
    await context.close();
  });

  it("closing the page keeps the place, checked or not", async () => {
    const { page, context } = await open();
    await checkWith(page, 2);
    await page.close();
    const again = await open({ context });
    assert.equal(await verdict(again.page).innerText(), "Not quite. The right answer is B.");
    await button(again.page, "Next question →").click();
    await waitForNumber(again.page, 8);
    await again.page.close(); // within the 400 ms before a normal save
    const third = await open({ context });
    await waitForNumber(third.page, 8);
    await context.close();
  });

  it("“Still checking…” after 3 seconds, and the answer still arrives", async () => {
    const { page, context } = await open();
    await page.route("**/answer", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 4500));
      await route.continue();
    });
    await option(page, 2).click();
    await button(page, "Check answer").click();
    assert.equal(await page.getByText("Still checking…").count(), 0);
    await page.getByText("Still checking…").waitFor();
    await verdict(page).waitFor();
    await context.close();
  });

  it("a failed check keeps the choice and can be tried again", async () => {
    const { page, context } = await open();
    await page.route("**/answer", (route) => route.fulfill({ status: 500, body: "{}" }));
    await option(page, 2).click();
    await button(page, "Check answer").click();
    await page.getByText("Couldn't check your answer.").waitFor();
    assert.equal(await page.locator(".qc-option[data-selected]").count(), 1);
    await page.unroute("**/answer");
    await button(page, "Try again").click();
    await verdict(page).waitFor();
    await context.close();
  });

  it("offline: the choice is kept, checked when the connection is back, and the next question is already there", async () => {
    const { page, context } = await open();
    await until(async () => page.evaluate(() => performance.getEntriesByType("resource").some(({ name }) => name.endsWith("/question/8"))), "question 8 was not preloaded");
    await context.setOffline(true);
    await page.getByText("You're offline. Your answers are kept and will be checked when you're back.").waitFor();
    await button(page, "Flag").click();
    await option(page, 2).click();
    await button(page, "Check answer").click();
    await page.getByText("You're offline. We'll check it when you're back.").waitFor();
    assert.equal(await verdict(page).count(), 0);
    await context.setOffline(false);
    await verdict(page).waitFor();
    await until(async () => (await session(page)).flagged[0] === 7, "the flag wasn't sent after the connection came back");
    await context.setOffline(true);
    await button(page, "Next question →").click();
    await waitForNumber(page, 8);
    await isReady(page);
    await context.setOffline(false);
    await context.close();
  });

  it("closed while offline and checking: the answer is sent on return", async () => {
    const { page, context } = await open();
    await context.setOffline(true);
    await option(page, 2).click();
    await button(page, "Check answer").click();
    await page.getByText("We'll check it when you're back.").waitFor();
    await page.close();
    await context.setOffline(false);
    const again = await open({ context });
    assert.equal(await verdict(again.page).innerText(), "Not quite. The right answer is B.");
    await context.close();
  });

  it("a question that doesn't load says so and can be tried again", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    await page.route("**/question/7", (route) => route.fulfill({ status: 500, body: "{}" }));
    await page.goto(`${BASE}${EXAM}/practice/sample`);
    await page.getByText("We couldn't load the question.").waitFor();
    await page.unroute("**/question/7");
    await button(page, "Try again").click();
    await isReady(page);
    await context.close();
  });

  it("the question and the next one both fail: Try again still appears, and brings both", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    await page.route("**/question/7", (route) => route.fulfill({ status: 500, body: "{}" }));
    // The next question fails last: it must not hide that this one failed.
    let hasNextFailed = false;
    await page.route("**/question/8", async (route) => {
      await page.getByText("We couldn't load the question.").waitFor();
      await route.fulfill({ status: 500, body: "{}" });
      hasNextFailed = true;
    });
    await page.goto(`${BASE}${EXAM}/practice/sample`);
    await until(() => hasNextFailed, "the next question was asked for too", 20_000);
    await page.waitForTimeout(300);
    assert.equal(await button(page, "Try again").count(), 1, "the page must not go back to loading");
    await page.unroute("**/question/7");
    await page.unroute("**/question/8");
    const next = page.waitForResponse("**/question/8");
    await button(page, "Try again").click();
    await isReady(page);
    assert.equal((await next).status(), 200);
    await context.close();
  });

  it("an unknown set says so, and a signed-out visitor logs in first", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    await page.goto(`${BASE}${EXAM}/practice/nope`);
    await page.getByText("We can't find this practice set.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Back to practice" }).getAttribute("href"), `${EXAM}/practice`);
    await context.clearCookies();
    assert.equal((await context.request.get(api("sample"))).status(), 404);
    await page.goto(`${BASE}${EXAM}/practice/sample`);
    await page.waitForURL(/\/login/);
    await context.close();
  });

  it("Stop asks first; Keep going has the focus, and keys behind the dialog do nothing", async () => {
    const { page, context } = await open();
    await button(page, "Stop").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Your place is kept.").waitFor();
    assert.equal(await dialog.getByRole("heading").innerText(), "Stop here?");
    await page.waitForFunction(() => document.activeElement?.textContent === "Keep going");
    await page.keyboard.press("2");
    await page.keyboard.press("f");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.locator(".qc-option[data-selected]").count(), 0);
    assert.equal(await button(page, "Flag").count(), 1);
    await button(page, "Stop").click();
    await dialog.getByRole("button", { name: "Stop" }).click();
    await page.waitForURL(`**${EXAM}/practice`);
    await context.close();
  });

  it("the set in two tabs: one runs it, and “Use this tab instead” brings the latest answer", async () => {
    const { page: first, context } = await open();
    await checkWith(first, 2);
    const second = await context.newPage();
    await second.goto(`${BASE}${EXAM}/practice/sample`);
    const notice = (page) => page.getByText("This set is open in another tab.");
    await notice(second).waitFor();
    await button(second, "Use this tab instead").click();
    await verdict(second).waitFor();
    await notice(first).waitFor();
    await context.close();
  });

  it("a check and a practice set don't lock each other, nor do two different sets", async () => {
    const { page, context } = await open();
    const check = await context.newPage();
    await check.goto(`${BASE}${EXAM}/check`);
    await check.locator(".check-stage .qc-option-hit").first().waitFor();
    const other = await open({ context, set: "sample-2" });
    await page.waitForTimeout(5_500); // two heartbeats, and longer than a lock stays fresh
    for (const tab of [page, check, other.page]) assert.equal(await tab.getByText("open in another tab").count(), 0);
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes("-lock:")).sort());
    assert.deepEqual(keys, ["rl:check-lock:b2c-commerce-developer", "rl:practice-lock:sample", "rl:practice-lock:sample-2"]);
    await context.close();
  });

  it("a review shows its label above the question, and a mixed set names each section", async () => {
    const { page, context } = await open({ set: "sample-review" });
    assert.equal(await page.locator(".qc-review").innerText(), "Review · 3 days later");
    assert.equal(await page.locator(".qc-section").innerText(), "APPLICATION DEVELOPMENT");
    const above = await page.evaluate(() => document.querySelector(".qc-review").getBoundingClientRect().bottom <= document.querySelector(".qc-text").getBoundingClientRect().top);
    assert.ok(above);
    const mixed = await open({ context, set: "sample-mixed" });
    assert.match(await mixed.page.locator(".practice-place").innerText(), /^ALL SECTIONS/);
    assert.equal(await mixed.page.locator(".qc-section").count(), 1);
    assert.equal(await mixed.page.locator(".qc-review").count(), 0);
    await context.close();
  });

  it("exam style: Next, no feedback, back to change an answer, a blank is allowed", async () => {
    const context = await newLearner();
    const page = await context.newPage();
    const bodies = [];
    page.on("response", async (response) => response.url().includes("/api/practice/") && bodies.push(await response.text().catch(() => "")));
    await page.goto(`${BASE}${EXAM}/practice/sample-exam`);
    await isReady(page);
    for (const name of ["Check answer", "I don't know"]) assert.equal(await button(page, name).count(), 0, name);
    await page.keyboard.press("3");
    await page.keyboard.press("Enter");
    await waitForNumber(page, 8);
    await button(page, "Next").click(); // left blank
    await waitForNumber(page, 9);
    await button(page, "Previous").click();
    await waitForNumber(page, 8);
    await button(page, "Previous").click();
    await waitForNumber(page, 7);
    assert.equal(await page.locator(".qc-option[data-selected] .qc-badge").innerText(), "C");
    await option(page, 0).click();
    await until(async () => (await session(page, "sample-exam")).answers[7]?.[0] === "o1", "the changed answer wasn't saved");
    await page.reload();
    await isReady(page);
    assert.equal(await page.locator(".qc-option[data-selected] .qc-badge").innerText(), "A");
    assert.equal(await page.locator(".qc-verdict, .qc-result-badge, .qc-trap").count(), 0);
    for (const body of bodies) assert.doesNotMatch(body, SECRETS);
    assert.equal((await page.request.post(`${api("sample-exam")}/answer`, { data: { n: 7, selected: ["o1"], dontKnow: false } })).status(), 409);
    await button(page, "Keys").click();
    const keys = await page.locator(".qc-keys-table").innerText();
    assert.match(keys, /Enter\s+Next question/);
    assert.doesNotMatch(keys, /Check answer|I don't know/);
    await context.close();
  });

  it("the last question finishes the set and opens screen 20's address; Back doesn't return to it", async () => {
    const { page, context } = await open({ set: "sample-exam" });
    await page.request.put(`${api("sample-exam")}/progress`, { data: { current: 20 } });
    await page.reload();
    await waitForNumber(page, 20);
    await isReady(page);
    await page.route("**/finish", (route) => route.fulfill({ status: 500, body: "{}" }));
    await button(page, "Finish set").click();
    await page.getByText("Couldn't finish the set. Your answers are saved.").waitFor();
    await page.unroute("**/finish");
    await button(page, "Try again").click();
    await page.waitForURL("**/practice/sample-exam/done");
    assert.equal(await page.evaluate(() => localStorage.getItem("rl:practice:sample-exam")), null);
    await page.goBack();
    assert.doesNotMatch(page.url(), /sample-exam/, "Back leaves the set");
    await page.goto(`${BASE}${EXAM}/practice/sample-exam`);
    await page.waitForURL("**/practice/sample-exam/done");
    await context.close();
  });

  it("Report works from practice, also for the story question", async () => {
    const { page, context } = await open();
    await context.request.post(`${api("sample")}/answer`, { data: { n: 7, selected: ["o2"], dontKnow: false } });
    await context.request.post(`${api("sample")}/answer`, { data: { n: 8, selected: ["m2", "m4"], dontKnow: false } });
    await context.request.put(`${api("sample")}/progress`, { data: { current: 9 } });
    await page.reload();
    await waitForNumber(page, 9);
    await isReady(page);
    await page.getByRole("button", { name: "Report this question" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("typo", { exact: false }).first().click();
    const answered = page.waitForResponse("**/api/reports");
    await dialog.getByRole("button", { name: /^Send/ }).click();
    const response = await answered;
    assert.equal(response.status(), 201);
    const sent = response.request().postDataJSON();
    assert.deepEqual([sent.context, sent.ref], ["practice", "#B2C-0145"]);
    assert.doesNotMatch(await (await page.request.get(`${BASE}/api/questions/lookup?ref=${encodeURIComponent("#B2C-0145")}`)).text(), SECRETS);
    // The card changes once the thank-you dialog closes.
    await page.keyboard.press("Escape");
    await page.locator(".qc-reported").waitFor({ state: "attached" });
    await context.close();
  });

  it("phones: Flag, Save and Report are at least 44 px tall, the bar holds Next, nothing scrolls sideways", async () => {
    const { page, context } = await open({ viewport: PHONE, hasTouch: true, isMobile: true });
    for (const selector of [".qc-flag:not(.qc-save)", ".qc-save", ".qc-report", ".practice-stop"]) {
      const { width, height } = await page.locator(selector).boundingBox();
      assert.ok(height >= 44 && width >= 44, `${selector}: ${width} × ${height}`);
    }
    assert.ok(await page.locator(".practice-name").evaluate((el) => el.scrollWidth <= el.clientWidth), "the section name isn't cut");
    assert.equal(await page.locator(".practice-phone-bar").count(), 0);
    await checkWith(page, 2);
    await until(async () => {
      const box = await verdict(page).boundingBox();
      return box.y >= 60 && box.y < 140;
    }, "the verdict isn't at the top");
    await page.locator(".practice-phone-bar").getByRole("button", { name: "Next question →" }).click();
    await waitForNumber(page, 8);
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} px scrolls sideways`);
    }
    await context.close();
  });

  it("phones: a checked option's words never run over its edge or the Trap label", async () => {
    const context = await newLearner({ viewport: PHONE, hasTouch: true, isMobile: true });
    for (const [i, picked] of [1, 2, 0].entries()) {
      const { page } = await open({ context, set: `sample-${i + 1}` });
      await checkWith(page, picked);
      for (const width of [320, 375]) {
        await page.setViewportSize({ width, height: 812 });
        const tight = await page.locator(".practice-stage .qc-option").evaluateAll((rows) =>
          rows.flatMap((row) => {
            const words = document.createRange();
            words.selectNodeContents(row.querySelector(".qc-strike"));
            const trap = row.querySelector(".qc-trap");
            const limit = trap ? trap.getBoundingClientRect().left : row.getBoundingClientRect().right;
            return Math.max(...[...words.getClientRects()].map(({ right }) => right)) > limit - 4 ? [row.textContent] : [];
          }),
        );
        assert.deepEqual(tight, [], `${width} px, option ${picked + 1} chosen`);
      }
      await page.close();
    }
    await context.close();
  });

  it("no accessibility violations, before, after, in exam style and in the dialog", async () => {
    const context = await newLearner();
    const scan = async (page, name) => {
      await page.addScriptTag({ path: AXE });
      const { violations } = await page.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] }));
      assert.deepEqual(violations.map(({ id, nodes }) => `${name}: ${id} ${nodes.map(({ target }) => target).join(" ")}`), []);
    };
    const { page } = await open({ context, set: "sample-review" });
    await scan(page, "before");
    await checkWith(page, 2);
    await scan(page, "after");
    await button(page, "Stop").click();
    await page.getByRole("dialog").waitFor();
    await scan(page, "stop");
    const exam = await open({ context, set: "sample-exam" });
    await scan(exam.page, "exam style");
    await context.close();
  });

  it("with motion on, only the new card's arrival moves, and keys don't wait for it", async () => {
    const { page, context } = await open({ set: "sample-exam", reducedMotion: "no-preference" });
    await page.keyboard.press("2");
    await page.keyboard.press("Enter");
    await page.keyboard.press("1");
    await waitForNumber(page, 8);
    await until(async () => (await session(page, "sample-exam")).answers[8]?.[0] === "m1", "a key pressed during the move was lost");
    assert.deepEqual((await session(page, "sample-exam")).answers[7], ["o2"]);
    await context.close();
  });
});
