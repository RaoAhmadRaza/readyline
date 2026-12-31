// End-to-end checks for taking the mock (screen 25). Needs a running dev site, because sign-in links come
// from the dev-only `devLink`, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/mock-exam.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const TIMER = "[role=timer]";
const NOT_SENT = "Not sent yet. Your answers are safe. Trying again.";
/** Seconds left in the tests that wait for the end. The clock already runs while the page opens, so a slow computer needs room. */
const NEAR_END = 45;
const SLOW = { timeout: 60_000 };

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function signedOut(viewport = DESKTOP, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  context.setDefaultTimeout(20_000);
  return context;
}

/** A browser signed in as a new learner, so no two tests share a mock. */
async function newContext(viewport, options) {
  const context = await signedOut(viewport, options);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `mock-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}

/** A fresh sample for this learner, opened. */
async function openMock({ viewport, context, sample = {}, ...options } = {}) {
  const owner = context ?? (await newContext(viewport, options));
  const { url } = await (await owner.request.post(`${BASE}/api/mocks`, { data: sample })).json();
  const page = await owner.newPage();
  await page.goto(BASE + url);
  return { page, context: owner, url, api: `${BASE}/api/mocks/${url.split("/").at(-1)}` };
}
const isReady = (page) => page.locator(".mock-exam-stage .qc-option-hit").first().waitFor();
async function openReady(options) {
  const opened = await openMock(options);
  await isReady(opened.page);
  return opened;
}

const shownNumber = async (page) => Number((await page.title()).match(/^Question (\d+) of 60 · Mock 2 · Readyline$/)?.[1]);
/** The question is open, but may still be loading. */
const waitForNumber = (page, n) => page.waitForFunction((title) => document.title.startsWith(title), `Question ${n} of 60`);
async function waitForQuestion(page, n) {
  await waitForNumber(page, n);
  await isReady(page);
}
const session = async (page, api) => (await page.request.get(api)).json();
const legend = async (page, root = ".mock-exam-aside") => (await page.locator(`${root} .mock-exam-count`).allTextContents()).map(Number);
const chosen = (page) => page.locator(".mock-exam-stage .qc-option[data-selected]").count();
const strip = (page) => page.locator(".mock-exam-strip[data-open]");
const clock = (page) => page.locator(`${TIMER} [aria-hidden]`);
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
const saved = (page, api, n, count = 1) => until(async () => (await session(page, api)).answers[n]?.length === count, `question ${n} was not saved`);

describe("taking the mock", { concurrency: 4 }, () => {
  it("opens where the learner was, with the right counts and clock", async () => {
    const { page, context } = await openReady();
    assert.equal(await shownNumber(page), 23);
    assert.deepEqual(await legend(page), [57, 5, 3]);
    assert.match(await clock(page).textContent(), /^21:(40|[1-3]\d)$/);
    assert.equal(await page.locator(".qc-option[data-selected]").textContent(), "AA search synonym");
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator("h1").textContent(), "Mock 2");
    assert.equal(await page.getByRole("button", { name: "Question 23, answered, flagged" }).getAttribute("aria-current"), "true");
    assert.equal(await page.getByRole("button", { name: "Question 33, blank" }).count(), 1);
    await context.close();
  });

  it("choosing shows at once, is saved, and survives a refresh with the question and hidden clock", async () => {
    const { page, context, api } = await openReady();
    await page.getByRole("button", { name: "Question 33, blank" }).click();
    await waitForQuestion(page, 33);
    assert.equal(await chosen(page), 0);
    await page.keyboard.press("2");
    assert.equal(await chosen(page), 1);
    assert.deepEqual(await legend(page), [58, 5, 2]);
    await saved(page, api, 33);
    await page.getByRole("button", { name: "Hide clock" }).click();
    await page.reload();
    await isReady(page);
    assert.equal(await shownNumber(page), 33);
    assert.equal(await page.locator(".qc-option[data-selected] .qc-badge").textContent(), "B");
    assert.equal(await clock(page).count(), 0);
    assert.match(await page.locator(TIMER).textContent(), /Clock hidden/);
    await page.getByRole("button", { name: "Show clock" }).click();
    assert.match(await clock(page).textContent(), /^21:/);
    await context.close();
  });

  it("an answer given just before closing the page is not lost", async () => {
    const { page, context, url } = await openReady();
    await page.getByRole("button", { name: "Question 46, blank" }).click();
    await waitForQuestion(page, 46);
    await page.keyboard.press("1");
    await page.close(); // within the 400 ms before a normal save
    const again = await context.newPage();
    await again.goto(BASE + url);
    await isReady(again);
    assert.deepEqual(await legend(again), [58, 5, 2]);
    await context.close();
  });

  it("opening a question and leaving it sends no answer", async () => {
    const { page, context } = await openReady();
    const sent = [];
    page.on("request", (request) => request.method() === "PUT" && sent.push(request.postDataJSON()));
    for (const n of [24, 25, 26]) {
      await page.keyboard.press("ArrowRight");
      await waitForQuestion(page, n);
    }
    await until(async () => sent.at(-1)?.current === 26, "the move was not saved");
    assert.deepEqual(sent.flatMap(({ changes }) => changes), []);
    await context.close();
  });

  it("arrows move one question, also when held down; G and Esc go to the grid and back", async () => {
    const { page, context } = await openReady();
    await page.keyboard.press("ArrowRight");
    await waitForQuestion(page, 24);
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains("qc-text")), "focus is on the question");
    await page.keyboard.press("ArrowLeft");
    await waitForQuestion(page, 23);
    await page.keyboard.down("ArrowRight");
    for (let i = 0; i < 5; i++) await page.keyboard.down("ArrowRight"); // repeats
    await page.keyboard.up("ArrowRight");
    assert.equal(await shownNumber(page), 24);

    await page.keyboard.press("g");
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute("data-n"));
    assert.equal(await focused(), "24");
    await page.keyboard.press("ArrowRight");
    assert.equal(await focused(), "25");
    await page.keyboard.press("ArrowDown");
    assert.equal(await focused(), "31");
    await page.keyboard.press("End");
    assert.equal(await focused(), "60");
    assert.equal(await shownNumber(page), 24, "arrows in the grid don't change the question");
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await waitForQuestion(page, 1);
    await page.keyboard.press("ArrowLeft");
    assert.equal(await shownNumber(page), 1);
    await page.keyboard.press("g");
    await page.keyboard.press("Escape");
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains("qc-text")));
    await context.close();
  });

  it("the phone bar moves, stops at both ends, and the sheet opens and closes", async () => {
    const { page, context } = await openReady({ viewport: PHONE, hasTouch: true, isMobile: true });
    await page.getByRole("button", { name: "Next", exact: true }).tap();
    await waitForQuestion(page, 24);
    await page.getByRole("button", { name: "Previous" }).tap();
    await waitForQuestion(page, 23);
    assert.equal(await page.locator(".mock-exam-aside").isVisible(), false);

    await page.getByRole("button", { name: "23 of 60" }).tap();
    const sheet = page.getByRole("dialog", { name: "Question 23 of 60" });
    await sheet.waitFor();
    assert.equal(await sheet.getByRole("heading").count(), 0, "the sheet's title is not a second heading");
    assert.deepEqual(await legend(page, ".mock-exam-sheet"), [57, 5, 3]);
    const heights = await sheet.locator(".mock-exam-square").evaluateAll((squares) => squares.map((square) => square.offsetHeight));
    assert.ok(heights.length === 60 && heights.every((height) => height >= 44));
    await sheet.getByRole("button", { name: "Question 60, answered" }).tap();
    await sheet.waitFor({ state: "detached" });
    await waitForQuestion(page, 60);
    const next = page.getByRole("button", { name: "Next", exact: true });
    assert.equal(await next.getAttribute("aria-disabled"), "true");
    await next.dispatchEvent("click");
    assert.equal(await shownNumber(page), 60);

    await page.getByRole("button", { name: "60 of 60" }).tap();
    await sheet.or(page.getByRole("dialog")).waitFor();
    await page.getByRole("button", { name: "Close" }).tap();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await context.close();
  });

  it("the review names what is left, goes there, and no key submits by accident", async () => {
    const { page, context, api } = await openReady();
    const finish = page.getByRole("button", { name: "Finish" });
    const review = page.getByRole("dialog", { name: "You have 3 blank and 5 flagged questions." });
    await finish.click();
    await review.waitFor();
    await page.waitForTimeout(250);
    const box = await review.boundingBox();
    assert.ok(Math.abs(box.x + box.width / 2 - 720) <= 1 && Math.abs(box.y + box.height / 2 - 450) <= 1, "centred");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Keep working");
    for (const key of ["ArrowRight", "ArrowLeft", "g"]) await page.keyboard.press(key);
    assert.equal(await shownNumber(page), 23, "keys do nothing behind the review");

    await review.getByRole("button", { name: "Go to blank" }).click();
    await waitForQuestion(page, 33);
    await review.waitFor({ state: "detached" });
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains("qc-text")), "focus is on the question");
    await finish.click();
    await review.getByRole("button", { name: "Go to flagged" }).click();
    await waitForQuestion(page, 7);
    await review.waitFor({ state: "detached" });

    await finish.focus();
    await page.keyboard.down("Enter");
    await review.waitFor();
    for (let i = 0; i < 8; i++) await page.keyboard.down("Enter"); // held down
    await page.keyboard.up("Enter");
    assert.ok(await review.isVisible());
    await page.keyboard.press("Enter"); // a fresh press closes it: the focus is on "Keep working"
    await review.waitFor({ state: "detached" });
    for (const key of ["Enter", "1", "x", "f", "Escape"]) await page.keyboard.press(key);
    assert.equal((await session(page, api)).status, "running");
    await context.close();
  });

  it("with nothing blank or flagged, the review only offers to submit", async () => {
    const { page, context } = await openReady({ sample: { blank: [], flagged: [] } });
    await page.getByRole("button", { name: "Finish" }).click();
    const review = page.getByRole("dialog", { name: "All 60 answered." });
    assert.deepEqual(await review.getByRole("button").allTextContents(), ["Submit my mock", "Keep working"]);
    await context.close();
  });

  it("submitting opens the result, clears this device, and can't be undone with Back", async () => {
    const { page, context, url, api } = await openReady();
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await page.waitForURL(`${BASE}${url}/result`);
    const { status, resultUrl } = await session(page, api);
    assert.deepEqual([status, resultUrl], ["finished", `${url}/result`]);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("rl:mock-exam:"))), []);
    await page.goto(BASE + url);
    await page.waitForURL(`${BASE}${url}/result`);
    await context.close();
  });

  it("a submit that fails says so, stops with “Keep working”, and works later", async () => {
    const { page, context, url, api } = await openReady();
    let calls = 0;
    await page.route("**/finish", (route) => (calls++, route.fulfill({ status: 503, json: {} })));
    await page.getByRole("button", { name: "Finish" }).click();
    const submit = page.getByRole("button", { name: "Submit my mock" });
    await submit.click();
    await page.getByRole("dialog").getByText(NOT_SENT).waitFor();
    assert.equal(await submit.getAttribute("aria-disabled"), "true");
    await submit.dispatchEvent("click");
    assert.equal(calls, 1, "more presses do nothing");
    await page.getByRole("button", { name: "Keep working" }).click();
    await page.waitForTimeout(5_500);
    assert.equal(calls, 1, "“Keep working” stops the retries");
    assert.equal((await session(page, api)).status, "running");
    await page.unroute("**/finish");
    await page.getByRole("button", { name: "Finish" }).click();
    await submit.click();
    await page.waitForURL(`${BASE}${url}/result`);
    await context.close();
  });

  it("a submit that fails after “Keep working” doesn't block the next one", async () => {
    const { page, context, url } = await openReady();
    let fail;
    await page.route("**/finish", (route) => (fail = () => route.abort()));
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await until(() => fail, "nothing was sent");
    await page.getByRole("button", { name: "Keep working" }).click();
    await fail();
    await page.waitForTimeout(500);
    await page.unroute("**/finish");
    await page.getByRole("button", { name: "Finish" }).click();
    assert.equal(await page.getByText(NOT_SENT).count(), 0);
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await page.waitForURL(`${BASE}${url}/result`);
    await context.close();
  });

  it("the answer keys do nothing while a dialog is open", async () => {
    const { page, context, api } = await openReady();
    const before = (await session(page, api)).answers;
    for (const name of ["Finish", "Report this question"]) {
      await page.getByRole("button", { name }).click();
      await page.getByRole("dialog").waitFor();
      for (const key of ["2", "3", "x", "ArrowRight"]) await page.keyboard.press(key);
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "detached" });
    }
    await page.waitForTimeout(700);
    assert.equal(await shownNumber(page), 23);
    assert.deepEqual((await session(page, api)).answers, before);
    await context.close();
  });

  for (const [name, button] of [["review", "Finish"], ["report", "Report"]]) {
    it(`a key pressed just as the ${name} opens, before the focus has moved, changes nothing`, async () => {
      const { page, context } = await openReady();
      const card = page.locator(".mock-exam-stage .qc-card");
      const before = [await card.locator("[data-selected]").textContent(), await card.locator("[data-ruled-out]").count(), await legend(page)];
      const opener = await page.getByRole("button", { name: button }).first().elementHandle();
      const pressed = await opener.evaluate(async (element) => {
        document.querySelectorAll(".mock-exam-stage [data-option-id]")[1].focus();
        const option = document.activeElement;
        const isThere = new Promise((resolve) => {
          const watcher = new MutationObserver(() => {
            if (!document.querySelector("[role='dialog']")) return;
            watcher.disconnect();
            const hadFocus = document.activeElement === option;
            for (const key of ["3", "x", "f", "ArrowDown", "ArrowRight"]) option.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
            resolve(hadFocus);
          });
          watcher.observe(document.body, { childList: true, subtree: true });
        });
        element.click();
        return isThere;
      });
      assert.equal(pressed, true, "the focus was still on the option");
      await page.waitForTimeout(200);
      assert.deepEqual([await card.locator("[data-selected]").textContent(), await card.locator("[data-ruled-out]").count(), await legend(page)], before);
      // Closed again, the very next key counts: the dialog is still fading out.
      await page.keyboard.press("Escape");
      await page.locator("[role='dialog'][data-open]").waitFor({ state: "detached" });
      await page.locator(".mock-exam-stage [data-option-id]").nth(2).focus();
      await page.keyboard.press("3");
      assert.equal(await card.locator(".qc-option[data-selected] .qc-badge").textContent(), "C");
      await context.close();
    });
  }

  it("offline: the learner keeps going, and “All answers saved” waits until they are", async () => {
    const { page, context, api } = await openReady({ sample: { blank: [23, 24, 25] } });
    // Everything is loaded early, so every question opens without a connection.
    await until(() => page.evaluate(() => performance.getEntriesByName(location.origin, "resource") && performance.getEntriesByType("resource").filter(({ name }) => name.includes("/questions?")).length >= 7), "not everything loaded");
    await context.setOffline(true);
    await strip(page).getByText("You're offline. Keep going, your answers are kept here.").waitFor();
    for (const n of [23, 24, 25]) {
      await page.keyboard.press("1");
      if (await page.locator(".qc-choose").count()) await page.keyboard.press("2");
      await page.keyboard.press("ArrowRight");
      await waitForQuestion(page, n + 1);
    }
    assert.deepEqual(await legend(page), [60, 5, 0]);
    let areSaved = false;
    page.on("response", (response) => (areSaved ||= response.url().endsWith("/progress") && response.ok()));
    await context.setOffline(false);
    await strip(page).getByText("Back online. All answers saved.").waitFor();
    assert.ok(areSaved);
    const { answers } = await session(page, api);
    for (const n of [23, 24, 25]) assert.ok(answers[n].length > 0);
    await strip(page).waitFor({ state: "detached", timeout: 7_000 });
    await context.close();
  });

  it("offline before a question loaded: says when it opens, and opens it", async () => {
    const context = await newContext();
    let isBlocked = false;
    await context.route("**/questions?*", (route) => (isBlocked || !/from=2\d&/.test(route.request().url()) ? route.abort() : route.continue()));
    const { page } = await openReady({ context });
    isBlocked = true;
    await context.setOffline(true);
    await strip(page).waitFor();
    await page.getByRole("button", { name: "Question 50, answered" }).click();
    await page.getByText("This question will open when you're back online.").waitFor();
    await context.unroute("**/questions?*");
    await context.setOffline(false);
    await isReady(page);
    assert.equal(await shownNumber(page), 50);
    await context.close();
  });

  it("load errors offer “Try again”, and it works", async () => {
    const context = await newContext();
    await context.route("**/questions?*", (route) => route.fulfill({ status: 500, json: {} }));
    const { page, url } = await openMock({ context });
    await page.getByText("We couldn't load this question.").waitFor();
    await context.unroute("**/questions?*");
    await page.getByRole("button", { name: "Try again" }).click();
    await isReady(page);

    await context.route(/\/api\/mocks\/[^/]+$/, (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto(BASE + url);
    await page.getByText("We couldn't open your mock.").waitFor();
    await context.unroute(/\/api\/mocks\/[^/]+$/);
    await page.getByRole("button", { name: "Try again" }).click();
    await isReady(page);
    await context.close();
  });

  it("saving that keeps failing is said after three times, and nothing is lost", async () => {
    const { page, context, api } = await openReady();
    await page.route("**/progress", (route) => route.fulfill({ status: 503, json: {} }));
    await page.getByRole("button", { name: "Question 59, blank" }).click();
    await waitForQuestion(page, 59);
    await page.keyboard.press("1");
    await strip(page).getByText(NOT_SENT).waitFor({ timeout: 25_000 }); // tries at 0.4 s, 5 s and 15 s
    await page.unroute("**/progress");
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); // shown again: tries at once
    await saved(page, api, 59);
    await strip(page).waitFor({ state: "detached" });
    await context.close();
  });

  for (const [minutes, sample] of [[30, { secondsLeft: 1802 }], [5, { secondsLeft: 302 }]]) {
    it(`“${minutes} minutes left.” shows and is read once, also when the clock is hidden`, async () => {
      const { page, context } = await openReady({ sample });
      await page.getByRole("button", { name: "Hide clock" }).click();
      const notice = page.locator(".mock-exam-notice");
      await notice.waitFor();
      assert.equal(await notice.textContent(), `${minutes} minutes left.`);
      assert.equal(await clock(page).count(), 0);
      const read = page.locator(".mock-exam-page > [aria-live=polite]");
      assert.equal(await read.textContent(), `${minutes} minutes left.`);
      await page.reload();
      await notice.waitFor();
      assert.equal(await read.textContent(), "", "a refresh doesn't read it again");
      await page.setViewportSize({ width: 375, height: 700 });
      const [bar, box] = [await page.locator(".mock-exam-bar").boundingBox(), await notice.boundingBox()];
      assert.ok(box.y >= bar.y && box.y + box.height <= bar.y + bar.height, "it stays inside the bar on phones");
      await context.close();
    });
  }

  it("going offline while saving fails says offline", async () => {
    const { page, context } = await openReady();
    await page.clock.install();
    await page.route("**/progress", (route) => route.fulfill({ status: 500, body: "{}" }));
    await page.keyboard.press("2");
    await until(async () => {
      await page.clock.runFor(3_000);
      return (await strip(page).textContent({ timeout: 200 }).catch(() => "")).includes("Not sent yet");
    }, "the trouble was not said");
    await context.setOffline(true);
    await until(async () => (await strip(page).textContent()).includes("You're offline"), "still the other message", 3_000);
    await context.close();
  });

  it("a changed device clock doesn't change the time left", async () => {
    const { page, context } = await openReady();
    await page.evaluate(() => {
      const real = Date.now;
      Date.now = () => real() + 3_600_000;
    });
    await page.waitForTimeout(1_000);
    assert.match(await clock(page).textContent(), /^21:/);
    await context.close();
  });

  it("after the computer sleeps, the clock asks the server again", async () => {
    const { page, context } = await openReady();
    // performance.now() can stand still during sleep, while the time of day goes on.
    await page.evaluate(() => {
      const real = performance.now.bind(performance);
      performance.now = () => real() - 600_000;
    });
    await page.waitForTimeout(3_000);
    assert.match(await clock(page).textContent(), /^21:/);
    await context.close();
  });

  it("time's up closes everything, locks, confirms, then opens the result", async () => {
    const { page, context, url, api } = await openReady({ sample: { secondsLeft: NEAR_END } });
    await page.getByRole("button", { name: "Hide clock" }).click();
    await page.getByRole("button", { name: "Report this question" }).click();
    await page.getByRole("dialog").waitFor();
    await page.getByRole("heading", { name: "Time's up." }).waitFor(SLOW);
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await page.locator(".qc-card, .mock-exam-grid").count(), 0);
    assert.equal(await clock(page).textContent(), "00:00");
    assert.equal(await page.getByRole("button", { name: /Finish|clock/ }).count(), 0);
    const before = (await session(page, api)).answers;
    for (const key of ["1", "ArrowRight", "g", "f", "Enter"]) await page.keyboard.press(key);
    await page.getByText("Your answers are in.").waitFor();
    assert.deepEqual((await session(page, api)).answers, before);
    await page.waitForURL(`${BASE}${url}/result`, SLOW);
    await context.close();
  });

  it("time's up without a connection never says the answers are in before they are", async () => {
    const { page, context, url, api } = await openReady({ sample: { secondsLeft: NEAR_END, blank: [23] } });
    await context.setOffline(true);
    await page.keyboard.press("1");
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("heading", { name: "Time's up." }).waitFor(SLOW);
    assert.equal(await page.getByRole("dialog").count(), 0, "the review closes");
    await page.getByText(NOT_SENT).waitFor();
    assert.equal(await page.getByText("Your answers are in.").count(), 0);
    await context.setOffline(false);
    await page.getByText("Your answers are in.").waitFor();
    assert.equal((await session(page, api)).answers[23].length, 1, "given before the end, so it counts");
    await page.waitForURL(`${BASE}${url}/result`, SLOW);
    await context.close();
  });

  it("one tab at a time: “Use it here” moves the mock, and the first tab stops saving", async () => {
    const { page: first, context, url, api } = await openReady();
    const second = await context.newPage();
    await second.goto(BASE + url);
    await second.getByRole("heading", { name: "This mock is open in another tab." }).waitFor();
    assert.equal(await second.locator(".qc-card, .mock-exam-grid").count(), 0);
    assert.match(await clock(second).textContent(), /^21:/);
    await second.getByRole("button", { name: "Use it here" }).click();
    await isReady(second);
    await first.getByRole("heading", { name: "This mock is open in another tab." }).waitFor();
    const fromFirst = [];
    first.on("request", (request) => request.method() !== "GET" && request.url().includes("/api/mocks/") && fromFirst.push(request.url()));
    await second.getByRole("button", { name: "Question 33, blank" }).click();
    await waitForQuestion(second, 33);
    await second.keyboard.press("1");
    await saved(second, api, 33);
    await first.waitForTimeout(700);
    assert.deepEqual(fromFirst, []);
    await context.close();
  });

  it("after “Use it here” the question waits for the server, so no press is lost", async () => {
    const { context, url, api } = await openReady();
    const second = await context.newPage();
    await second.goto(BASE + url);
    await second.getByRole("button", { name: "Use it here" }).waitFor();
    await second.route(/\/api\/mocks\/[^/]+$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await second.getByRole("button", { name: "Use it here" }).click();
    await second.getByRole("button", { name: "Question 33, blank" }).click();
    await waitForQuestion(second, 33);
    await second.keyboard.press("1");
    await saved(second, api, 33);
    await context.close();
  });

  it("a tab that was just closed doesn't lock the mock", async () => {
    const context = await newContext();
    // The closed tab's lock can still be there for a moment when the mock opens again.
    await context.addInitScript(() => {
      if (!location.pathname.includes("/mocks/")) return;
      const key = `rl:mock-exam-lock:${location.pathname.split("/").at(-1)}`;
      localStorage.setItem(key, JSON.stringify({ tab: "closed", at: Date.now() }));
      const { getItem } = Storage.prototype;
      Storage.prototype.getItem = function (name) {
        if (name === key) setTimeout(() => localStorage.removeItem(key), 100);
        return getItem.call(this, name);
      };
    });
    const { page } = await openMock({ context });
    await isReady(page);
    await context.close();
  });

  it("desktop: Previous is off on question 1, Next on question 60", async () => {
    const { page, context } = await openReady();
    for (const [n, off, on] of [[1, "Previous", "Next"], [60, "Next", "Previous"]]) {
      await page.locator(`.mock-exam-aside [data-n="${n}"]`).click();
      await waitForQuestion(page, n);
      const button = page.getByRole("button", { name: off, exact: true });
      assert.equal(await button.getAttribute("aria-disabled"), "true");
      assert.equal(await button.evaluate((node) => getComputedStyle(node).opacity), "0.4");
      await button.click({ force: true });
      assert.equal(await shownNumber(page), n);
      assert.equal(await page.getByRole("button", { name: on, exact: true }).getAttribute("aria-disabled"), null);
    }
    await context.close();
  });

  it("another learner gets the 404 page, and the API refuses what the page can't send", async () => {
    const { page, context, url, api } = await openReady();
    const stranger = await newContext();
    assert.equal((await stranger.request.get(api)).status(), 404);
    const lost = await stranger.newPage();
    await lost.goto(BASE + url);
    await lost.waitForFunction(() => !document.querySelector(".mock-exam-page"));
    const put = (data, headers) => page.request.put(`${api}/progress`, { data, headers });
    assert.equal((await put({ changes: [{ n: 61, at: 1 }], current: 1 })).status(), 400);
    assert.equal((await put({ changes: [], current: 0 })).status(), 400);
    assert.equal((await put("{", { "content-type": "application/json" })).status(), 400);
    assert.equal((await put("x", { "content-type": "text/plain" })).status(), 415);
    assert.equal((await put({ changes: [], current: 1, padding: "x".repeat(33_000) })).status(), 413);
    assert.equal((await page.request.post(`${api}/finish`, { data: { changes: [], reason: "time" } })).status(), 409, "there is still time");
    assert.equal((await page.request.get(`${api}/questions?from=1&count=11`)).status(), 400);
    const response = await page.request.get(api);
    assert.match(response.headers()["cache-control"], /no-store/);
    await stranger.close();
    await context.close();
  });

  it("signed out: the page asks for the login and returns, and the API gives nothing", async () => {
    const { context, url, api } = await openReady();
    const visitor = await signedOut();
    const page = await visitor.newPage();
    await page.goto(BASE + url);
    assert.equal(page.url(), `${BASE}/login?next=${encodeURIComponent(url)}`);
    for (const path of ["", "/questions?from=1&count=5"]) assert.equal((await visitor.request.get(api + path)).status(), 404);
    assert.equal((await visitor.request.post(`${BASE}/api/mocks`, { data: {} })).status(), 404);
    // Logging out ends it in this browser as well, although the guest cookie stays.
    await context.request.post(`${BASE}/api/auth/logout`, { headers: { origin: BASE }, maxRedirects: 0 });
    assert.equal((await context.request.get(api)).status(), 404);
    await visitor.close();
    await context.close();
  });

  it("nothing leaks before the end: not in the page, not in any response", async () => {
    const context = await newContext();
    const bodies = [];
    context.on("response", async (response) => {
      if (response.url().includes("/api/")) bodies.push(await response.text().catch(() => ""));
    });
    const { page } = await openReady({ context });
    await page.route("**/finish", (route) => route.fulfill({ status: 503, json: {} }));
    const html = [];
    await page.getByRole("button", { name: "Question 1, answered" }).click();
    for (let n = 1; n <= 60; n++) {
      await waitForQuestion(page, n);
      await isReady(page);
      if (n % 12 === 0) await page.keyboard.press("3"); // changes some answers
      if (n % 10 === 0) html.push(await page.content());
      if (n < 60) await page.keyboard.press("ArrowRight");
    }
    await page.getByRole("button", { name: "Finish" }).click();
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await page.getByText(NOT_SENT).waitFor();
    html.push(await page.content());

    const banned = new Set(["section", "topic", "correct", "correctOptionIds", "reason", "reasons", "guide", "takeaway", "score"]);
    const names = [];
    const values = [];
    const walk = (value, key) => {
      if (banned.has(key) || (key === "source" && typeof value !== "string")) names.push(key);
      if (typeof value === "string") values.push(value);
      else if (value && typeof value === "object") for (const [name, child] of Object.entries(value)) walk(child, name);
    };
    assert.ok(bodies.length >= 8);
    for (const body of bodies.filter(Boolean)) walk(JSON.parse(body));
    assert.deepEqual(names, []);
    assert.ok(!values.includes("Setup"));
    // One reason from each section of the bank stands for all of them; the unit test checks every field.
    const secrets = ["Application development", "Data management", "B2C site", "It runs its content once for each item.", "It tells search that the two words mean the same.", "One account there gives access"];
    for (const text of [...html, ...bodies]) for (const secret of secrets) assert.ok(!text.includes(secret), secret);
    await context.close();
  });

  for (const width of [320, 375, 768, 1024, 1440, 720]) {
    it(`fits ${width === 720 ? "at 200% zoom (720 px)" : `${width} px`} without sideways scrolling, and nothing is covered`, async () => {
      const { page, context } = await openReady({ viewport: { width, height: 700 }, sample: { secondsLeft: 1799 } });
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.ok(await fits());
      const boxes = await page.locator(".mock-exam-bar :is(h1, .mock-exam-notice, [role=timer], button)").evaluateAll((parts) =>
        parts.map((part) => (part.matches(".mock-exam-finish") ? part.firstElementChild : part.matches(".mock-exam-eye") ? part.querySelector("svg") : part).getBoundingClientRect().toJSON()).filter(({ width }) => width > 1).sort((a, b) => a.left - b.left),
      );
      for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i].left >= boxes[i - 1].right, `bar parts ${i - 1} and ${i} overlap at ${width}`);
      if (width >= 375) {
        const timer = await page.locator(TIMER).boundingBox();
        assert.ok(Math.abs(timer.x + timer.width / 2 - (await page.evaluate(() => document.documentElement.clientWidth)) / 2) <= 1, "the clock is in the centre");
      }
      const isPhone = width < 1024;
      const title = await page.locator(".qc-heading").evaluate((node) => ({ lines: Math.round(node.clientHeight / parseFloat(getComputedStyle(node).lineHeight)), font: getComputedStyle(node).fontFamily }));
      assert.match(title.font, /^"?cabinet/);
      if (width >= 375) assert.equal(title.lines, 1, `the title is on one line at ${width}`);
      for (const name of ["Previous", "Next"]) assert.equal(await page.getByRole("button", { name, exact: true }).count(), 1, `one “${name}” at ${width}`);
      assert.equal(await page.locator(".mock-exam-phone-bar").isVisible(), isPhone);
      if (isPhone) {
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
        const [last, bar] = await Promise.all([page.locator(".mock-exam-independent").boundingBox(), page.locator(".mock-exam-phone-bar").boundingBox()]);
        assert.ok(last.y + last.height <= bar.y, "the bottom bar covers nothing");
      }
      await page.getByRole("button", { name: "Finish" }).click();
      const review = await page.getByRole("dialog").boundingBox();
      assert.ok(review.x >= 0 && review.x + review.width <= width);
      assert.ok(await fits());
      await context.close();
    });
  }

  it("with reduced motion every change is instant", async () => {
    const { page, context } = await openReady({ viewport: PHONE, reducedMotion: "reduce" });
    await page.getByRole("button", { name: "23 of 60" }).click();
    await page.getByRole("dialog").waitFor();
    const moving = await page.evaluate(() =>
      [...document.querySelectorAll("[class*='mock-exam-']")].filter((node) => {
        const { animationName, transitionDuration } = getComputedStyle(node);
        return animationName !== "none" || transitionDuration.split(", ").some((time) => parseFloat(time) > 0.001);
      }).map((node) => node.className),
    );
    assert.deepEqual(moving, []);
    await context.close();
  });

  it("has no serious accessibility problems in any state", async () => {
    const scan = async (page, name) => {
      await page.waitForTimeout(300);
      await page.addScriptTag({ path: AXE });
      const problems = await page.evaluate(async () => (await window.axe.run(document)).violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 160)}`));
      assert.deepEqual(problems, [], name);
    };
    const { page, context, url } = await openReady();
    await scan(page, "question");
    await page.getByRole("button", { name: "Finish" }).click();
    await scan(page, "review");
    const second = await context.newPage();
    await second.goto(BASE + url);
    await second.getByRole("button", { name: "Use it here" }).waitFor();
    await scan(second, "other tab");
    await context.close();
    const phone = await openReady({ viewport: PHONE });
    await phone.page.getByRole("button", { name: "23 of 60" }).click();
    await scan(phone.page, "sheet");
    await phone.context.close();
    const late = await openMock({ sample: { secondsLeft: 0 } });
    await late.page.route("**/finish", (route) => route.fulfill({ status: 503, json: {} }));
    await late.page.reload();
    await late.page.getByRole("heading", { name: "Time's up." }).waitFor();
    await scan(late.page, "time's up");
    await late.context.close();
  });

  // ---------- With the shared question card

  it("arrows never change an answer, whatever has the focus", async () => {
    const { page, context, api } = await openReady();
    const before = (await session(page, api)).answers;
    const multi = (await session(page, api)).needs.findIndex((count) => count > 1) + 1;
    for (const [n, focus] of [[23, ".qc-option[data-selected] .qc-option-hit"], [23, ".qc-option:not([data-selected]) .qc-option-hit"], [23, ".qc-text"], [multi, ".qc-option-hit"]]) {
      await page.locator(`.mock-exam-aside [data-n="${n}"]`).click();
      await waitForQuestion(page, n);
      await page.locator(focus).first().focus();
      await page.keyboard.press("ArrowRight");
      await waitForQuestion(page, n + 1);
      await page.keyboard.press("ArrowLeft");
      await waitForQuestion(page, n);
    }
    await page.waitForTimeout(700);
    assert.deepEqual((await session(page, api)).answers, before);
    await context.close();
  });

  it("F and the Flag button change the grid, and the card has the page's only “Question 23 of 60” heading", async () => {
    const { page, context, api } = await openReady();
    assert.equal(await page.getByRole("heading", { name: "Question 23 of 60" }).count(), 1);
    await page.keyboard.press("f");
    assert.deepEqual(await legend(page), [57, 4, 3]);
    await page.getByRole("button", { name: "Flag", exact: true }).click();
    assert.deepEqual(await legend(page), [57, 5, 3]);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await waitForQuestion(page, 24);
    await until(async () => (await session(page, api)).flagged.includes(23), "the flag was not saved");
    await context.close();
  });
});
