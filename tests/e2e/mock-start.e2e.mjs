// End-to-end checks for the mock list and starting a mock (screen 24). Needs a running dev site, because the samples and
// the sign-in links exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/mock-start.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import "../helpers/resolve-ts.mjs";

const { mockItems } = await import("@/mocks/mock-exam/bank");
const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "b2c-commerce-developer";
const MOCKS = `${BASE}/exams/${EXAM}/mocks`;
const API = `${BASE}/api/mocks`;
/** Each sample, and the first words of its card. */
const SAMPLES = {
  first: "Mock 1 Planned for today",
  close: "Mock 2 Planned for Saturday 16 January 60 questions, 105 minutes 105:00 60 questions None of these questions are in practice. You took mock 1 today. A gap of a day or more gives a fairer result.",
  tomorrow: "Mock 3 60 questions, 105 minutes 105:00 60 questions None of these questions are in practice. Your exam is tomorrow. Rest is worth more than a mock tonight.",
  running: "Mock 2 is running.",
  "time-up": "Time's up for mock 2. Your answers are kept. See result",
  free: "Example of the mock screen: a clock, question 23 of 60 with four options, and a grid of all 60 questions.",
  ended: "Example of the mock screen",
  used: "You've used all 3 mocks. Keep practising your weak sections. We'll tell you here when a new one is ready. Choose practice",
  "no-plan": "Mock 2 60 questions, 105 minutes",
};

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function signedOut(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  return context;
}

/** A browser signed in as a new learner: "paid" has the sample learner's access and mock 1, "free" has nothing. */
async function newContext(options, kind = "paid") {
  const context = await signedOut(options);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `${kind}-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}

async function openList(options, { sample, kind } = {}) {
  const context = await newContext(options, kind);
  const page = await context.newPage();
  await page.goto(sample ? `${MOCKS}?sample=${sample}` : MOCKS);
  await list(page).waitFor();
  await hearsClicks(page);
  return { context, page };
}

const main = (page) => page.locator("main.mock-start");
const list = (page) => main(page).locator(".mock-start-rest");
const card = (page) => main(page).locator("section").first();
const startButton = (page, n = 2) => main(page).getByRole("button", { name: `Start mock ${n}` });
const dialog = (page) => page.getByRole("dialog");
const clockButton = (page) => page.getByRole("button", { name: "Start the clock" });
const words = async (locator) => (await locator.textContent()).replace(/\s+/g, " ").trim();
const start = (request, number, exam = EXAM) => request.post(API, { data: { exam, number } });
const inMock = (page) => page.locator(".mock-exam-stage .qc-option-hit").first().waitFor();
const isFocused = (locator) => locator.evaluate((element) => element === document.activeElement);
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
/** The server sends the button before React listens to it, and a press in between does nothing. */
const hearsClicks = (page) =>
  until(() => main(page).locator(".mock-start-button").evaluate((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))), "the page never got its scripts");
/** Every request that could start a mock. */
function watchStarts(page) {
  const sent = [];
  page.on("request", (request) => request.method() === "POST" && request.url() === API && sent.push(request.postDataJSON()));
  return sent;
}
async function openDialog(page, n) {
  await startButton(page, n).click();
  await dialog(page).waitFor();
}

describe("the mock list", { concurrency: 3 }, () => {
  it("the whole way: start, come back, go on, submit, and mock 3 is next", async () => {
    const { context, page } = await openList();
    const sent = watchStarts(page);
    assert.equal(await page.title(), "Full mocks | Readyline");
    await openDialog(page);
    assert.match(await words(dialog(page)), /^Ready to start mock 2\?105 minutes\..*This is your second mock\. Once you start the clock, a refund isn't possible\./);
    await clockButton(page).click();
    await inMock(page);
    assert.deepEqual(sent, [{ exam: EXAM, number: 2 }]);
    assert.equal(await page.title(), "Question 1 of 60 · Mock 2 · Readyline");
    assert.match(await page.locator("[role=timer] [aria-hidden]").textContent(), /^(105:00|104:[345]\d)$/);
    const url = page.url();

    await page.waitForTimeout(1100);
    await page.goBack();
    await main(page).getByText("Mock 2 is running.").waitFor();
    assert.equal(await dialog(page).count(), 0, "the dialog is closed after Back");
    const left = () => words(main(page).locator("[role=timer] [aria-hidden]"));
    const first = await left();
    assert.match(first, /^104:\d\d left\.$/);
    await until(async () => (await left()) !== first, "the time stood still");

    await main(page).getByRole("link", { name: "Go back to it" }).click();
    await page.waitForURL(url);
    await inMock(page);
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await page.waitForURL(`${url}/result`);
    await page.goto(MOCKS);
    await startButton(page, 3).waitFor();
    assert.match(await words(card(page)), /^Mock 3 ?Planned for Sunday 17 January.*You took mock 2 today\./);
    assert.deepEqual(await main(page).locator(".mock-start-row-name").allTextContents(), ["Mock 2", "Mock 1"]);
    await startButton(page, 3).click();
    assert.doesNotMatch(await words(dialog(page)), /refund/, "only the second mock ends the refund");
    await context.close();
  });

  // Next keeps the pages you leave in memory, hidden: the start dialog, and the mock before this one.
  it("the keys work in a mock opened from here, and in the next one", async () => {
    const { context, page } = await openList();
    const shown = (selector) => page.locator(`.mock-exam-stage ${selector}`).filter({ visible: true });
    async function tryKeys(n) {
      await openDialog(page, n);
      await clockButton(page).click();
      await page.waitForURL((url) => /\/mocks\/[^/]+$/.test(url.pathname));
      await shown(".qc-option-hit").first().waitFor();
      const isPicked = (index) => shown("[data-option-id]").nth(index).evaluate((row) => row.matches("[aria-checked='true'], :has([aria-checked='true'], :checked)"));
      await page.keyboard.press("2");
      await until(() => isPicked(1), `mock ${n}: 2 did not pick the second option`, 3000);
      await page.keyboard.press("f");
      await shown("button").filter({ hasText: "Flagged" }).waitFor({ timeout: 3000 });
      await page.keyboard.press("ArrowRight");
      await page.getByRole("heading", { name: "Question 2 of 60" }).waitFor({ timeout: 3000 });
      await page.keyboard.press("g");
      await until(() => page.evaluate(() => document.activeElement.matches(".mock-exam-square")), `mock ${n}: G did not open the grid`, 3000);
    }
    await tryKeys(2);
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await page.waitForURL("**/result");
    await page.locator("main.mock-result h1").filter({ hasText: "Not yet." }).waitFor();
    await page.getByRole("link", { name: "Mocks", exact: true }).first().click();
    await tryKeys(3);
    await context.close();
  });

  it("pressing twice starts once: a double click, and Enter twice", async () => {
    for (const press of [(button) => button.dblclick(), async (button, page) => { await button.focus(); await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); }]) {
      const { context, page } = await openList();
      const sent = watchStarts(page);
      await openDialog(page);
      await press(clockButton(page), page);
      await inMock(page);
      assert.equal(sent.length, 1);
      await context.close();
    }
  });

  it("two tabs at once open the same mock, and other numbers are refused", async () => {
    const context = await newContext();
    const answers = await Promise.all(Array.from({ length: 5 }, () => start(context.request, 2)));
    assert.deepEqual(answers.map((answer) => answer.status()).toSorted(), [200, 200, 200, 200, 201]);
    const bodies = await Promise.all(answers.map((answer) => answer.json()));
    assert.equal(new Set(bodies.map(({ url }) => url)).size, 1);
    assert.deepEqual(Object.keys(bodies[0]), ["url"], "nothing else leaves");
    for (const number of [1, 3, 4]) {
      const refused = await start(context.request, number);
      assert.deepEqual([refused.status(), await refused.json()], [409, { reason: "changed" }]);
    }
    await context.close();
  });

  it("a lost answer: the dialog says so, and trying again opens the mock that had started", async () => {
    const { context, page } = await openList();
    let first;
    await page.route(API, async (route) => {
      if (first) return route.continue();
      first = await (await route.fetch()).json();
      return route.fulfill({ status: 503, body: "" });
    });
    await openDialog(page);
    await clockButton(page).click();
    await dialog(page).getByText("We couldn't open your mock. Try again.").waitFor();
    assert.equal(await clockButton(page).getAttribute("aria-busy"), null);
    await clockButton(page).click();
    await inMock(page);
    assert.equal(page.url(), BASE + first.url);
    await context.close();
  });

  it("while it is sending, nothing closes the dialog or sends again", async () => {
    const { context, page } = await openList();
    const sent = watchStarts(page);
    let release;
    const held = new Promise((resolve) => (release = resolve));
    await page.route(API, async (route) => {
      await held;
      await route.continue();
    });
    await openDialog(page);
    await clockButton(page).click();
    assert.equal(await clockButton(page).getAttribute("aria-busy"), "true");
    await page.keyboard.press("Escape");
    await page.mouse.click(5, 500);
    await page.getByRole("button", { name: "Not now" }).click();
    await clockButton(page).click({ force: true }); // forced: Playwright would wait until it is enabled
    await page.waitForTimeout(300);
    assert.equal(await dialog(page).count(), 1);
    release();
    await inMock(page);
    assert.equal(sent.length, 1);
    await context.close();
  });

  it("looking, refreshing, opening the dialog and leaving it start nothing", async () => {
    const { context, page } = await openList();
    const sent = watchStarts(page);
    await page.reload();
    await hearsClicks(page);
    await startButton(page).focus();
    await page.keyboard.down("Enter");
    await dialog(page).waitFor();
    for (let i = 0; i < 5; i++) await page.keyboard.down("Enter"); // still held
    await page.keyboard.up("Enter");
    assert.equal(await dialog(page).count(), 1, "the held key pressed nothing in the dialog");
    assert.equal(await isFocused(page.getByRole("button", { name: "Not now" })), true);
    await page.keyboard.press("Tab");
    assert.equal(await isFocused(clockButton(page)), true);
    await page.keyboard.press("Tab");
    await until(() => isFocused(page.getByRole("button", { name: "Not now" })), "Tab stays inside");
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "detached" });
    assert.equal(await isFocused(startButton(page)), true, "the focus is back");
    await openDialog(page);
    await page.getByRole("button", { name: "Not now" }).click();
    await dialog(page).waitFor({ state: "detached" });
    assert.deepEqual(sent, []);
    await page.reload();
    assert.match(await words(card(page)), /^Mock 2 ?Planned/);
    await context.close();
  });

  it("a page left open: the mock was finished elsewhere, so nothing starts and the page catches up", async () => {
    const { context, page } = await openList();
    const { url } = await (await start(context.request, 2)).json();
    await context.request.post(`${BASE}/api/mocks/${url.split("/").at(-1)}/finish`, { data: { changes: [], reason: "submit" } });
    await openDialog(page);
    await clockButton(page).click();
    await main(page).getByText("This page was out of date. It's up to date now.").waitFor();
    await startButton(page, 3).waitFor();
    assert.equal(await dialog(page).count(), 0);
    await until(() => isFocused(main(page).locator("h1")), "the button is gone, so the focus goes to the title");
    assert.match(await words(card(page)), /^Mock 3/);
    await context.close();
  });

  it("offline: the button says why, sends nothing, and recovers by itself", async () => {
    const { context, page } = await openList();
    const sent = watchStarts(page);
    await context.setOffline(true);
    await main(page).getByText("Connect to start a mock.").waitFor();
    assert.equal(await startButton(page).getAttribute("aria-disabled"), "true");
    await startButton(page).click({ force: true });
    await page.waitForTimeout(200);
    assert.equal(await dialog(page).count(), 0);
    await context.setOffline(false);
    await until(async () => (await startButton(page).getAttribute("aria-disabled")) === null, "the button didn't come back");

    await openDialog(page);
    await context.setOffline(true);
    await dialog(page).getByText("Connect to start a mock.").waitFor();
    await clockButton(page).click({ force: true });
    await context.setOffline(false);
    await until(async () => (await clockButton(page).getAttribute("aria-disabled")) === null, "the dialog didn't come back");
    assert.deepEqual(sent, [], "a press made offline is never sent later");
    await clockButton(page).click();
    await inMock(page);
    await context.close();
  });

  it("the time runs out on this page, and “See result” finishes the mock", async () => {
    const context = await newContext();
    await context.request.post(API, { data: { secondsLeft: 6 } });
    const page = await context.newPage();
    await page.goto(MOCKS);
    await main(page).getByText("Time's up for mock 2.").waitFor();
    assert.match(await words(card(page)), /Your answers are kept\. ?See result$/);
    await card(page).getByRole("link", { name: "See result" }).click();
    await page.waitForURL("**/result");
    // "Counting your answers…" may show first, while the page loads.
    await page.getByRole("heading", { level: 1, name: "Not yet. Setup is under 60%.", exact: true }).waitFor();
    await context.close();
  });

  it("every sample shows its own state, with one h1, one main button and the last line", async () => {
    const { context, page } = await openList();
    for (const [name, says] of Object.entries(SAMPLES)) {
      await page.goto(`${MOCKS}?sample=${name}`);
      await list(page).waitFor();
      const shown = await words(card(page));
      assert.ok(shown.replaceAll(" ", "").startsWith(says.replaceAll(" ", "")), `${name}: ${shown.slice(0, 200)}`);
      assert.equal(await page.locator("h1").count(), 1, name);
      assert.equal(await main(page).locator(".mock-start-button").count(), 1, name);
      assert.equal(await main(page).getByText("Independent. Not affiliated with Salesforce.").count(), 1, name);
    }
    await page.goto(`${MOCKS}?sample=nothing-like-this`);
    assert.match(await words(card(page)), /^Mock 2/);
    await context.close();
  });

  it("the links go where they should", async () => {
    const { context, page } = await openList(undefined, { sample: "free" });
    const href = (name) => main(page).getByRole("link", { name }).first().getAttribute("href");
    assert.equal(await href("See what you get"), `/checkout?exam=${EXAM}`);
    assert.equal(await href("How we decide"), "/method#ready");
    await page.goto(`${MOCKS}?sample=used`);
    assert.equal(await href("Choose practice"), `/exams/${EXAM}/practice`);
    await main(page).getByRole("link", { name: "See result for mock 1" }).click();
    await page.waitForURL(`${MOCKS}/sample-1/result`);
    await page.locator("main.mock-result h1").waitFor();
    await context.close();
  });

  it("loading keeps the page still, and a failure can be tried again", async () => {
    const context = await newContext();
    await context.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((seen) => seen.getEntries().forEach((entry) => (window.shift += entry.value))).observe({ type: "layout-shift", buffered: true });
    });
    const page = await context.newPage();
    await page.goto(`${MOCKS}?sample=loading`, { waitUntil: "commit" });
    await main(page).getByText("Loading your mocks").waitFor({ state: "attached" });
    assert.equal(await words(main(page).locator("h1")), "Full mocks");
    await list(page).locator(".mock-start-ready").waitFor();
    await page.waitForTimeout(300);
    assert.ok((await page.evaluate(() => window.shift)) < 0.1, "layout shift");

    await page.goto(`${MOCKS}?sample=failed`);
    await main(page).getByText("We couldn't load your mocks.").waitFor();
    await main(page).getByRole("button", { name: "Try again" }).click();
    await startButton(page).waitFor();
    await context.close();
  });

  it("the free page: nothing in the examples can be reached, and a request by hand is refused", async () => {
    const { context, page } = await openList(undefined, { kind: "free" });
    const order = [];
    await main(page).locator("h1").focus();
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement.textContent));
    }
    assert.deepEqual(order, ["See what you get", "How we decide →"]);
    const refused = await start(context.request, 1);
    assert.deepEqual([refused.status(), await refused.json()], [403, { reason: "access" }]);
    await page.reload();
    await main(page).getByText("Full mocks come with full access").waitFor();
    assert.equal(await main(page).getByText("is running").count(), 0);
    await context.close();
  });

  it("signed out goes to the login and back; bad requests are refused", async () => {
    const guest = await signedOut();
    const page = await guest.newPage();
    await page.goto(MOCKS);
    assert.match(page.url(), /\/login\?.*mocks/);
    assert.equal((await start(guest.request, 2)).status(), 404);
    await guest.close();
    const context = await newContext();
    for (const data of [{ exam: EXAM }, { exam: EXAM, number: 0 }, { exam: EXAM, number: 1.5 }, { exam: EXAM, number: "2" }, { exam: 5, number: 2 }])
      assert.equal((await context.request.post(API, { data })).status(), 400, JSON.stringify(data));
    assert.equal((await start(context.request, 2, "nope")).status(), 404);
    assert.equal((await start(context.request, 1, "agentforce-sales-consultant")).status(), 403);
    assert.equal((await context.request.get(`${BASE}/exams/nope/mocks`)).status(), 404);
    await context.close();
  });

  it("refused while still logged in: the dialog says so and stays; once the login has ended, the login page", async () => {
    const { context, page } = await openList();
    await openDialog(page);
    await page.route(API, (route) => route.fulfill({ status: 404, json: {} }));
    await clockButton(page).click();
    await dialog(page).getByText("We couldn't open your mock. Try again.").waitFor();
    assert.equal(await clockButton(page).getAttribute("aria-busy"), null);
    await page.unroute(API);
    await context.clearCookies();
    await clockButton(page).click();
    await page.waitForURL("**/login?**");
    await context.close();
  });

  it("an exam without mocks offers none", async () => {
    const context = await newContext({}, "free");
    const page = await context.newPage();
    await page.goto(`${BASE}/exams/agentforce-sales-consultant/mocks`);
    await main(page).getByText("Mocks for this exam aren't ready yet.").waitFor();
    assert.equal(await main(page).locator(".mock-start-button, .mock-start-later").count(), 0);
    await context.close();
  });

  it("no question of the mock reaches this page, also with one running and one finished", async () => {
    const context = await newContext();
    const page = await context.newPage();
    const seen = [];
    page.on("response", (response) => {
      if (response.url().startsWith(BASE) && !/\.(woff2|png|svg|ico)/.test(response.url())) seen.push(response.text().catch(() => ""));
    });
    const { url } = await (await start(context.request, 2)).json();
    await page.goto(MOCKS);
    await list(page).waitFor();
    await context.request.post(`${BASE}/api/mocks/${url.split("/").at(-1)}/finish`, { data: { changes: [], reason: "submit" } });
    for (const query of ["", "?sample=free", "?sample=used"]) {
      await page.goto(MOCKS + query);
      await list(page).waitFor();
    }
    const all = (await Promise.all(seen)).join("\n");
    assert.ok(all.length > 100_000, "the page and its scripts were read");
    for (const { text, options } of mockItems()) for (const secret of [text, ...options.map(({ reason }) => reason)]) assert.ok(!all.includes(secret), secret);
    await context.close();
  });

  for (const width of [320, 375, 768, 1024, 1168, 1440]) {
    it(`fits ${width} px without sideways scrolling, small text or small targets`, async () => {
      const { context, page } = await openList({ viewport: { width, height: 800 } });
      const check = (name) =>
        page.evaluate((state) => {
          const problems = [];
          if (document.documentElement.scrollWidth > innerWidth) problems.push("scrolls sideways");
          for (const element of document.querySelectorAll("main.mock-start *, .mock-start-dialog *")) {
            const hasText = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.data.trim());
            const box = element.getBoundingClientRect();
            if (!box.width || element.closest(".small-switch, .sr-only")) continue;
            const label = `${element.className}: ${element.textContent.slice(0, 30)}`;
            if (hasText && parseFloat(getComputedStyle(element).fontSize) < 13) problems.push(`small text, ${label}`);
            if (element.matches("a, button") && box.height < 44) problems.push(`small target, ${label}`);
            const frame = element.parentElement.closest(".mock-start-card, .mock-start-white, .mock-start-row, .mock-start-example, .mock-start-dialog");
            const edge = frame && frame.getBoundingClientRect().right - parseFloat(getComputedStyle(frame).paddingRight);
            if (edge && box.right > edge + 1.5 && !element.matches("svg *")) problems.push(`past the padding, ${label}`);
          }
          return problems.map((problem) => `${state}: ${problem}`);
        }, name);
      const problems = await check("list");
      await openDialog(page);
      await page.waitForTimeout(250);
      problems.push(...(await check("dialog")));
      for (const sample of ["running", "free", "used", "tomorrow"]) {
        await page.goto(`${MOCKS}?sample=${sample}`);
        await list(page).waitFor();
        problems.push(...(await check(sample)));
      }
      assert.deepEqual(problems, []);
      await context.close();
    });
  }

  it("with reduced motion nothing animates", async () => {
    const { context, page } = await openList({ reducedMotion: "reduce" });
    await startButton(page).click();
    await dialog(page).waitFor();
    assert.equal(await page.evaluate(() => document.getAnimations().filter(({ effect }) => effect.target?.closest?.(".mock-start, .mock-start-dialog, .mock-start-backdrop")).length), 0);
    await context.close();
  });

  it("has no serious accessibility problems in any state", async () => {
    const { context, page } = await openList();
    const scan = async (name) => {
      await page.addScriptTag({ path: AXE });
      const { violations } = await page.evaluate(() => window.axe.run({ include: [document.querySelector(".mock-start-dialog") ?? "main.mock-start"] }));
      assert.deepEqual(violations.filter(({ impact }) => ["serious", "critical"].includes(impact)).map(({ id, nodes }) => `${name}: ${id} ${nodes[0].html.slice(0, 120)}`), []);
    };
    for (const name of Object.keys(SAMPLES)) {
      await page.goto(`${MOCKS}?sample=${name}`);
      await list(page).waitFor();
      await scan(name);
    }
    await page.goto(MOCKS);
    await openDialog(page);
    await page.waitForTimeout(250);
    await scan("dialog");
    await context.close();
  });
});
