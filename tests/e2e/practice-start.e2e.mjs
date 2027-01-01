// End-to-end checks for choosing practice (screen 18). Needs a running dev site, because the sample learner
// and the sign-in links are dev-only, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/practice-start.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "/exams/b2c-commerce-developer";
const PHONE = { width: 375, height: 812 };
const TABLET = { width: 768, height: 1024 };
const DESKTOP = { width: 1440, height: 900 };
const SECRETS = /correctOptionIds|every developer sets up this file|upload settings for your code|decidingWords/;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function newContext(options) {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce", ...options });
  context.setDefaultTimeout(20_000);
  return context;
}

/** The sample learner: paid, after mock 1. */
async function ahmed(options) {
  const context = await newContext(options);
  await context.request.get(`${BASE}/dev/sign-in?next=/home`, { maxRedirects: 0 });
  return context;
}

/** A new, free account, so no two tests share a set. */
async function newLearner(options) {
  const context = await newContext(options);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `start-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}

async function open(context, query = "") {
  const page = await context.newPage();
  await page.goto(`${BASE}${EXAM}/practice${query}`);
  await page.getByRole("heading", { level: 1, name: "What do you want to practise?" }).waitFor();
  await page.waitForLoadState("networkidle");
  return page;
}

const button = (page, name) => page.getByRole("button", { name, exact: true });
const radio = (page, name) => page.getByRole("radio", { name, exact: true });
const sectionNames = (page) => page.locator(".practice-start-name").allInnerTexts();
const text = async (locator) => (await locator.innerText()).replace(/\s+/g, " ");
const startButton = (page) => page.locator(".practice-start-go .practice-start-primary");

async function noAxeViolations(page, state) {
  await page.addScriptTag({ path: AXE });
  const found = await page.evaluate(async () => (await window.axe.run(document.querySelector("main"))).violations.map(({ id, nodes }) => `${id}: ${nodes[0].target}`));
  assert.deepEqual(found, [], state);
}

describe("choosing practice", { concurrency: 2 }, () => {
  it("after mock 1: reviews first, sections by marks at risk, and no answers in the page", async () => {
    const context = await ahmed();
    const page = await context.newPage();
    const response = await page.goto(`${BASE}${EXAM}/practice`);
    assert.doesNotMatch(await response.text(), SECRETS);
    await page.waitForLoadState("networkidle");
    await page.getByText("6 reviews due today.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Start reviews" }).getAttribute("href"), `${EXAM}/reviews`);
    assert.deepEqual(await sectionNames(page), [
      "All sections, mixed like the exam",
      "Application development",
      "Data management using Business Manager",
      "Setup",
      "Work with a B2C site",
    ]);
    const setup = page.locator(".practice-start-section", { hasText: "Setup" });
    assert.match(await text(setup), /11% of the exam · 9 new of 22 57% Weak Early estimate/);
    assert.equal(await startButton(page).innerText(), "Start 10 mixed questions");
    assert.equal(await page.title(), "Practice · Readyline");
    await noAxeViolations(page, "sample learner");
    await context.close();
  });

  it("the button's words follow every choice, topics open with their section, and the choice is remembered", async () => {
    const context = await ahmed();
    const page = await open(context);
    assert.equal(await radio(page, "Cartridge paths").count(), 0, "closed until its section is chosen");
    await radio(page, "Setup").check();
    assert.equal(await startButton(page).innerText(), "Start 10 Setup questions");
    await page.getByText("Only 9 new questions left. The rest will be ones you've seen.").waitFor();
    assert.equal(await radio(page, "30").isDisabled(), true);
    await page.getByText("This section has 22 questions.").waitFor();
    await radio(page, "20").check();
    await radio(page, "Cartridge paths").check();
    assert.equal(await startButton(page).innerText(), "Start 20 Cartridge paths questions");
    await page.getByRole("radio", { name: /Exam style/ }).check();
    await page.reload();
    await page.waitForLoadState("networkidle");
    assert.equal(await startButton(page).innerText(), "Start 20 Cartridge paths questions");
    assert.equal(await page.getByRole("radio", { name: /Exam style/ }).isChecked(), true);
    await context.close();
  });

  it("?section, ?topic and ?size choose on arrival: the guide's and home's links", async () => {
    const context = await ahmed();
    for (const [query, label] of [
      ["?section=data-management", "Start 10 Data management using Business Manager questions"],
      ["?topic=code-versions", "Start 10 Code versions questions"],
      ["?section=setup&size=20", "Start 20 Setup questions"],
      ["?section=nope&size=99", "Start 10 mixed questions"],
    ]) {
      const page = await open(context, query);
      assert.equal(await startButton(page).innerText(), label, query);
      await page.close();
    }
    await context.close();
  });

  it("start opens that set; stopping offers it again; a new one and Back both work", async () => {
    const context = await newLearner();
    const page = await open(context);
    await radio(page, "Setup").check();
    await startButton(page).click();
    await page.waitForURL(/\/practice\/set-[\w-]+$/);
    await page.locator(".practice-stage [data-option-id]").first().waitFor();
    assert.match(await page.title(), /^Question 1 of 10/);
    const first = page.url();

    await button(page, "Stop").click();
    await page.getByRole("dialog").getByRole("button", { name: "Stop", exact: true }).click();
    await page.waitForURL(`**${EXAM}/practice`);
    await page.getByText("Setup · question 1 of 10").waitFor();
    assert.equal(await page.getByRole("link", { name: "Continue" }).getAttribute("href"), new URL(first).pathname);
    assert.equal(await startButton(page).getAttribute("aria-busy"), null, "not still starting");

    await button(page, "Start a new one").click();
    await page.waitForURL((url) => /\/practice\/set-/.test(url.pathname) && url.href !== first);
    await page.locator(".practice-stage [data-option-id]").first().waitFor();
    await page.goBack();
    await page.waitForURL(`**${EXAM}/practice`);
    await page.getByText("Setup · question 1 of 10").waitFor();
    assert.equal(await startButton(page).getAttribute("aria-busy"), null);
    await context.close();
  });

  it("an unfinished set of mistakes: Start a new one starts mistakes again", async () => {
    const context = await newLearner();
    // The reviews page's sample list, for this learner only.
    await context.request.get(`${BASE}${EXAM}/reviews?sample=day`);
    const started = await context.request.post(`${BASE}/api/reviews/b2c-commerce-developer/start`, { data: { from: "mistakes" } });
    const first = (await started.json()).url;
    const page = await open(context);
    await page.getByText("Your mistakes · question 1 of 10").waitFor();
    await button(page, "Start a new one").click();
    await page.waitForURL((url) => /\/practice\/[\w-]{36}$/.test(url.pathname) && url.pathname !== first);
    const session = await (await context.request.get(`${BASE}/api/practice/${page.url().split("/").at(-1)}`)).json();
    assert.deepEqual([session.name, session.total], ["Your mistakes", 10]);
    await context.close();
  });

  it("a miss in an ordinary set is on the reviews page straight away, back tomorrow", async () => {
    const context = await newLearner();
    const page = await open(context);
    await startButton(page).click();
    await page.waitForURL(/\/practice\/set-[\w-]+$/);
    await button(page, "I don't know").click();
    await page.getByText("This comes back tomorrow.").waitFor();
    await page.goto(`${BASE}${EXAM}/reviews`);
    await page.getByRole("heading", { level: 1, name: "Nothing due today." }).waitFor();
    await page.getByText(/^Next: 1 on \w+\.$/).waitFor();
    await page.getByRole("tab", { name: "All mistakes 1", exact: true }).waitFor();
    await context.close();
  });

  it("a free account: its count, full access, then the limit with the guide, and reviews only when some are due", async () => {
    const context = await newLearner();
    const page = await open(context);
    await page.getByText("10 of 10 free questions left today.").waitFor();
    assert.equal(await page.getByRole("link", { name: "All practice questions come with full access." }).getAttribute("href"), "/pricing");
    assert.equal(await radio(page, "20").isDisabled(), true);
    await page.getByText("A free account gets 10 new questions a day.").waitFor();

    const started = await context.request.post(`${BASE}/api/practice`, { data: { exam: "b2c-commerce-developer", section: "setup", size: 30, mode: "exam" } });
    assert.equal(started.status(), 201);
    const set = (await started.json()).url.split("/").at(-1);
    const session = await (await context.request.get(`${BASE}/api/practice/${set}`)).json();
    assert.deepEqual([session.total, session.style, session.name], [10, "exam", "Setup"]);
    for (let n = 1; n <= 10; n += 1) {
      const { question } = await (await context.request.get(`${BASE}/api/practice/${set}/question/${n}`)).json();
      await context.request.put(`${BASE}/api/practice/${set}/progress`, { data: { answers: { [n]: [question.options[0].id] } } });
    }

    await page.reload();
    await page.getByText("That's your 10 for today. The guide is still open.").waitFor();
    assert.equal(await startButton(page).count(), 0);
    assert.equal(await page.locator("a.practice-start-primary").innerText(), "Open the guide");
    assert.equal(await page.getByRole("link", { name: "Open the guide" }).getAttribute("href"), `${EXAM}/guide`);
    assert.equal(await page.getByRole("link", { name: "Start reviews" }).count(), 0, "the misses of today come back tomorrow");
    const refused = await context.request.post(`${BASE}/api/practice`, { data: { exam: "b2c-commerce-developer", section: "all", size: 10, mode: "practice" } });
    assert.equal(refused.status(), 403);
    await noAxeViolations(page, "limit reached");
    await context.close();

    const sample = await ahmed();
    const due = await open(sample, "?sample=limit");
    await due.getByText("That's your 10 for today. Reviews and the guide are still open.").waitFor();
    assert.equal(await due.locator("a.practice-start-primary").innerText(), "Start reviews");
    assert.equal(await due.locator("a.practice-start-primary").getAttribute("href"), `${EXAM}/reviews`);
    await sample.close();
  });

  it("signed out, no set starts", async () => {
    const context = await newContext();
    const response = await context.request.post(`${BASE}/api/practice`, { data: { exam: "b2c-commerce-developer", section: "all", size: 10, mode: "practice" } });
    assert.equal(response.status(), 401);
    await context.close();
  });

  it("the other states: no answers yet, continue, free with 4 left, a whole section seen", async () => {
    const context = await ahmed();
    const fresh = await open(context, "?sample=new");
    assert.equal(await fresh.getByText("Not measured yet").count(), 4);
    await noAxeViolations(fresh, "no answers yet");

    const resumed = await open(context, "?sample=continue");
    await resumed.locator(".practice-start-banner", { hasText: /question \d+ of \d+/ }).waitFor();
    await noAxeViolations(resumed, "continue");

    const free = await open(context, "?sample=free");
    await free.getByText("4 of 10 free questions left today.").waitFor();
    assert.equal(await startButton(free).innerText(), "Start 4 mixed questions");
    await noAxeViolations(free, "free");

    const seen = await open(context, "?sample=seen&section=setup");
    await seen.getByText("You've seen all 22. Practise them again, or clear your mistakes.").waitFor();
    assert.equal(await seen.getByRole("link", { name: "clear your mistakes" }).getAttribute("href"), `${EXAM}/reviews`);
    await noAxeViolations(seen, "seen all");
    await context.close();
  });

  it("offline: no new set, and it says so; a failed start can be tried again", async () => {
    const context = await ahmed();
    const page = await open(context, "?section=setup");
    await context.setOffline(true);
    await page.getByText("Connect to start a new set.").waitFor();
    assert.equal(await startButton(page).getAttribute("aria-disabled"), "true");
    await startButton(page).click({ force: true });
    assert.match(page.url(), /\/practice\?section=setup$/);
    await context.setOffline(false);
    await page.getByText("Connect to start a new set.").waitFor({ state: "detached" });
    await page.route("**/api/practice", (route) => route.fulfill({ status: 500, body: "{}" }));
    await startButton(page).click();
    await page.getByText("Couldn't start the set. Try again.").waitFor();
    assert.equal(await startButton(page).getAttribute("aria-busy"), null);
    await context.close();
  });

  it("offline: Continue stays on the page and says why, and works again on return", async () => {
    const context = await newLearner();
    const started = await context.request.post(`${BASE}/api/practice`, { data: { exam: "b2c-commerce-developer", section: "setup", size: 10, mode: "practice" } });
    const { url } = await started.json();
    const page = await open(context);
    const here = page.url();
    const link = page.getByRole("link", { name: "Continue", exact: true });
    await context.setOffline(true);
    await link.click(); // at once, before the page has noticed
    await page.getByText("Connect to continue this set.").waitFor();
    assert.equal(await link.getAttribute("aria-disabled"), "true");
    await link.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    assert.equal(page.url(), here);
    await noAxeViolations(page, "offline");
    await context.setOffline(false);
    await page.getByText("Connect to continue this set.").waitFor({ state: "hidden" });
    await link.click();
    await page.waitForURL(`**${url}`);
    await context.close();
  });

  it("with the keyboard only: choose with the arrows, start with Enter", async () => {
    const context = await newLearner();
    const page = await open(context);
    await radio(page, "All sections, mixed like the exam").focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(await radio(page, "Application development").isChecked(), true);
    await startButton(page).focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/practice\/set-[\w-]+$/);
    await context.close();
  });

  for (const viewport of [PHONE, TABLET, DESKTOP]) {
    it(`at ${viewport.width}px: nothing sideways, targets to tap, and the start button in its place`, async () => {
      const context = await ahmed({ viewport });
      const page = await open(context, "?section=setup");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
      const small = await page.locator(".practice-start :is(button, .practice-start-pick, .practice-start-topic, .practice-start-size, .practice-start-mode, .practice-start-primary, .practice-start-outline)").evaluateAll((nodes) =>
        nodes.filter((node) => node.getBoundingClientRect().height < 44).map((node) => node.textContent),
      );
      assert.deepEqual(small, []);
      // Size and mode are reachable at every width.
      assert.equal(await radio(page, "10").isVisible(), true);
      assert.equal(await page.getByRole("radio", { name: /Exam style/ }).isVisible(), true);

      const box = (selector) => page.locator(selector).first().boundingBox();
      const start = await box(".practice-start-go .practice-start-primary");
      if (viewport.width >= 900) {
        const [sections, side] = [await box(".practice-start-sections"), await box(".practice-start-side")];
        assert.ok(side.x >= sections.x + sections.width, "the card is on the right");
        const share = sections.width / (sections.width + side.width);
        assert.ok(share > 0.55 && share < 0.65, `sections take about 60%: ${share}`);
        await page.mouse.wheel(0, 2000);
        await page.waitForTimeout(100);
        assert.ok((await box(".practice-start-side")).y >= 0, "the card stays in view");
      } else {
        // Stuck to the bottom before any scrolling: on a phone, just above the menu's tabs.
        const floor = viewport.width < 700 ? (await box(".menu-tabs-bar")).y : viewport.height;
        assert.ok(start.y + start.height <= floor + 1 && start.y + start.height > floor - 40, `${start.y + start.height} against ${floor}`);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const [mode, bar] = [await box(".practice-start-mode:last-of-type"), await box(".practice-start-go")];
        assert.ok(mode.y + mode.height <= bar.y + 1, "the bar covers nothing once the page ends");
      }
      await context.close();
    });
  }
});
