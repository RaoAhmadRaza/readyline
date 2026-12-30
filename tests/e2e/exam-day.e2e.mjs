// End-to-end checks for exam day and after (screen 29). Needs a running dev site, because the samples and the sign-in links
// exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/exam-day.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "/exams/b2c-commerce-developer";
const PAGE = `${BASE}${EXAM}/exam-day`;
const API = `${BASE}/api${EXAM.replace("exams", "exam-day")}`;
const PHONE = { viewport: { width: 375, height: 812 } };
const SAMPLES = ["before", "not-ready", "today", "after", "passed", "not-this-time", "not-yet", "no-date", "no-plan"];

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** Each test has a sample learner of its own. */
async function newContext(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `paid-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
/** The server sends the page before React listens to it. */
const ready = (page) =>
  until(
    () => page.locator(".exam-day").evaluate((main) => [...main.querySelectorAll("button, input")].every((element) => Object.keys(element).some((key) => key.startsWith("__reactProps")))),
    "the page never got its scripts",
  );
async function go(page, query) {
  await page.goto(`${PAGE}?${query}`);
  await ready(page);
}
async function open(sample, options) {
  const context = await newContext(options);
  const page = await context.newPage();
  await go(page, `sample=${sample}`);
  return { context, page };
}
const heading = (page, name) => page.getByRole("heading", { level: 1, name });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const said = (page, answer) => page.locator(".exam-day-said", { hasText: answer }).waitFor();
const saved = (page) => page.getByText("Saved", { exact: true }).waitFor();
const isFocused = (locator) => locator.evaluate((element) => element === document.activeElement);
function watchSaves(page) {
  const sent = [];
  page.on("request", (request) => request.method() === "PUT" && request.url().startsWith(API) && sent.push(request.postDataJSON()));
  return sent;
}

describe("before the exam", () => {
  it("booking, facts, the last days and three tips", async () => {
    const { context, page } = await open("before");
    await heading(page, "Your exam is in 7 days.").waitFor();
    const book = page.getByRole("link", { name: "Book on the official site" });
    assert.deepEqual([await book.getAttribute("href"), await book.getAttribute("target")], ["https://trailheadacademy.salesforce.com/home", "_blank"]);
    assert.deepEqual(await page.locator(".exam-day-facts b").allInnerTexts(), ["60", "5", "105", "65%"]);
    assert.deepEqual(await page.locator(".exam-day-days time").allInnerTexts(), ["Thu 21 Jan", "Fri 22 Jan", "Sat 23 Jan", "Sun 24 Jan"]);
    assert.equal(await page.getByText("Checked on 12 December 2026").count(), 1);
    assert.equal(await page.locator(".exam-day-tips li").count(), 3);
    await context.close();
  });

  it("not ready: practice for the weakest section, or another date in the same card", async () => {
    const { context, page } = await open("not-ready");
    await heading(page, "You're not at the ready line yet.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Book on the official site" }).count(), 0);
    assert.equal(await page.getByRole("link", { name: "Make the best of the days left" }).getAttribute("href"), `${EXAM}/practice?section=setup`);
    await button(page, "Move my date").click();
    assert.equal(await page.getByLabel("When is your exam?").inputValue(), "2027-01-24");
    await page.getByLabel("When is your exam?").fill("2027-02-28");
    await button(page, "Save my date").click();
    const title = heading(page, "Your exam is in 43 days.");
    await title.waitFor();
    await until(() => isFocused(title), "the new title has the focus");
    await context.close();
  });

  it("the same date again closes the question", async () => {
    const { context, page } = await open("not-ready");
    await button(page, "Move my date").click();
    await button(page, "Save my date").click();
    await until(async () => (await page.getByLabel("When is your exam?").count()) === 0, "the question closed");
    assert.ok(await isFocused(heading(page, "You're not at the ready line yet.")));
    await context.close();
  });

  it("today: the tips and nothing to study", async () => {
    const { context, page } = await open("today");
    await heading(page, "Today. You've done the work.").waitFor();
    assert.equal(await page.locator(".exam-day-tips li").count(), 3);
    assert.equal(await page.locator(".exam-day a, .exam-day button").count(), 0);
    await context.close();
  });

  it("no date: an error first, then a date turns the page around", async () => {
    const { context, page } = await open("no-date");
    const field = page.getByLabel("When is your exam?");
    await button(page, "Save my date").click();
    await page.getByText("Pick a date, or tick 'No date yet'.").waitFor();
    assert.ok(await isFocused(field));
    await page.getByLabel("No date yet").check({ force: true });
    await button(page, "Save my date").click();
    await saved(page);
    await page.getByLabel("No date yet").uncheck({ force: true });
    await field.fill("2027-03-14");
    await button(page, "Save my date").click();
    await page.getByText("Sunday 14 March 2027").waitFor();
    await context.close();
  });
});

describe("after the exam", () => {
  it("passed: each choice is saved at once and is still there after a reload", async () => {
    const { context, page } = await open("after");
    const saves = watchSaves(page);
    await button(page, "I passed").click();
    const title = heading(page, "Well done. You earned it.");
    await title.waitFor();
    await until(() => isFocused(title), "the title has the focus");
    const consent = page.getByRole("checkbox", { name: /May we count your answer/ });
    assert.equal(await consent.isChecked(), false);
    await page.getByRole("radio", { name: "Not sure" }).check();
    await saved(page);
    await consent.check();
    await until(() => saves.length === 3, "three saves");
    await saved(page);
    assert.deepEqual(saves.map(({ answer, match, mayCount }) => [answer, match, mayCount]), [["passed", null, false], ["passed", "unsure", false], ["passed", "unsure", true]]);
    await page.reload();
    await said(page, "I passed");
    assert.ok(await page.getByRole("radio", { name: "Not sure" }).isChecked());
    assert.ok(await consent.isChecked());
    await context.close();
  });

  it("changing the answer drops what belonged to the first one", async () => {
    const { context, page } = await open("passed");
    await page.getByRole("checkbox").check();
    await saved(page);
    await button(page, "Change your answer").click();
    assert.equal(await button(page, "I passed").getAttribute("aria-pressed"), "true");
    await button(page, "Not this time").click();
    await heading(page, /That's a hard day/).waitFor();
    await button(page, "Change your answer").click();
    await button(page, "I passed").click();
    await heading(page, "Well done. You earned it.").waitFor();
    assert.equal(await page.getByRole("checkbox").isChecked(), false);
    await context.close();
  });

  it("not this time: some percentages are enough, and they decide the next step", async () => {
    const { context, page } = await open("not-this-time");
    const next = page.getByRole("link", { name: "Practise your weakest section" });
    assert.equal(await next.getAttribute("href"), `${EXAM}/practice?section=setup`);
    assert.equal(await page.getByText("Your access stays open until 4 January 2028.").count(), 1);
    const box = page.getByLabel("Application development");
    assert.equal(await box.inputValue(), "");
    await box.fill("140");
    await button(page, "Save").click();
    await page.getByText("Use a whole number from 0 to 100.").waitFor();
    assert.ok(await isFocused(box));
    await box.fill("48");
    await page.getByLabel("Setup").fill("60%");
    await box.press("Enter");
    await saved(page);
    await page.getByText("Your weakest section on your result sheet: Application development.").waitFor();
    assert.equal(await next.getAttribute("href"), `${EXAM}/practice?section=application-development`);
    await page.reload();
    assert.deepEqual([await box.inputValue(), await page.getByLabel("Setup").inputValue(), await page.getByLabel("Work with a B2C site").inputValue()], ["48", "60", ""]);
    await context.close();
  });

  it("not taken yet: the new date moves the plan and turns the page around", async () => {
    const { context, page } = await open("after");
    await button(page, "I haven't taken it yet").click();
    await said(page, "I haven't taken it yet");
    await page.getByLabel("When is your exam?").fill("2027-02-07");
    await page.getByText("13 days from today").waitFor();
    await button(page, "Save my date").click();
    await page.getByText("Your exam is in 13 days.").first().waitFor();
    await context.close();
  });

  it("couldn't save: the choice stays, and Try again saves it", async () => {
    const { context, page } = await open("fails");
    await button(page, "I passed").click();
    await page.getByText("Couldn't save.").waitFor();
    assert.equal(await button(page, "I passed").getAttribute("aria-pressed"), "true");
    assert.equal(await heading(page, "How did it go?").count(), 1);
    await button(page, "Try again").click();
    await heading(page, "Well done. You earned it.").waitFor();
    await context.close();
  });

  it("two quick answers: the second one wins", async () => {
    const { context, page } = await open("after");
    await page.route(`${API}`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });
    const saves = watchSaves(page);
    await button(page, "I passed").click();
    await button(page, "Not this time").click();
    await heading(page, /That's a hard day/).waitFor();
    assert.deepEqual(saves.map(({ answer }) => answer), ["passed", "not-this-time"]);
    await page.reload();
    await said(page, "Not this time");
    await context.close();
  });

  it("offline: the choice waits, and is saved when the connection is back", async () => {
    const { context, page } = await open("after");
    await context.setOffline(true);
    await button(page, "I passed").click();
    await page.getByText("You're offline. Your answers are kept").waitFor();
    assert.equal(await button(page, "I passed").getAttribute("aria-pressed"), "true");
    assert.equal(await page.getByText("Couldn't save.").count(), 0);
    await context.setOffline(false);
    await heading(page, "Well done. You earned it.").waitFor();
    await context.close();
  });

  it("from home: the answer is saved once, and the address forgets it", async () => {
    const context = await newContext();
    const page = await context.newPage();
    await page.goto(`${PAGE}?answer=not-this-time`);
    await heading(page, /That's a hard day/).waitFor();
    await until(() => !page.url().includes("answer="), "the address is clean");
    await go(page, "answer=passed");
    await said(page, "Not this time");
    await context.close();
  });

  it("a session that ended leads to the login page", async () => {
    const { context, page } = await open("after");
    await context.clearCookies();
    await button(page, "I passed").click();
    await page.waitForURL(/\/login/);
    await context.close();
  });
});

describe("the server", () => {
  it("refuses guests, wrong dates and anything the page doesn't send", async () => {
    const context = await newContext();
    const put = async (data, url = API, by = context) => (await by.request.put(url, { data })).status();
    const good = { examDate: "2027-01-24", answer: "passed", match: null, mayCount: false, sections: {}, sample: "after" };
    assert.equal(await put(good), 200);
    assert.equal(await put({ ...good, sample: "before" }), 409);
    assert.equal(await put({ ...good, examDate: "2027-01-20" }), 409);
    for (const wrong of [{ answer: "failed" }, { match: "maybe" }, { mayCount: "yes" }, { sections: { Setup: 101 } }, { sections: { Other: 50 } }, { sections: null }, { examDate: "soon" }]) {
      assert.equal(await put({ ...good, ...wrong }), 400, JSON.stringify(wrong));
    }
    assert.equal(await put({ examDate: "2027-01-25", sample: "after" }, `${API}/date`), 422);
    assert.equal(await put({ examDate: 7, sample: "after" }, `${API}/date`), 400);
    assert.equal(await put(good, API.replace("b2c-commerce-developer", "nothing")), 404);
    const guest = await browser.newContext();
    assert.equal(await put(good, API, guest), 401);
    assert.equal(await put({ examDate: "2027-02-07" }, `${API}/date`, guest), 401);
    await Promise.all([guest.close(), context.close()]);
  });
});

describe("everyone can use it", () => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    it(`fits at ${width} px, with one title, readable text and targets big enough to tap`, async () => {
      const { context, page } = await open("before", { viewport: { width, height: 812 }, reducedMotion: "reduce" });
      for (const sample of SAMPLES) {
        await go(page, `sample=${sample}`);
        if (sample === "not-ready") await button(page, "Move my date").click();
        const found = await page.locator(".exam-day").evaluate((main) => {
          const shown = (element) => element.checkVisibility() && element.getBoundingClientRect().width > 1;
          const targets = [...main.querySelectorAll("a, button, input")].filter(shown).map((element) => element.closest("label") ?? element);
          const texts = [...main.querySelectorAll("*")].filter((element) => shown(element) && [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim()));
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            titles: main.querySelectorAll("h1").length,
            small: targets.filter((element) => element.getBoundingClientRect().height < 44).map((element) => element.outerHTML.slice(0, 80)),
            tiny: texts.filter((element) => parseFloat(getComputedStyle(element).fontSize) < 13).map((element) => element.textContent),
            mint: [...main.querySelectorAll("a, button")].filter((element) => shown(element) && getComputedStyle(element).backgroundColor === "rgb(166, 233, 197)").length,
          };
        });
        assert.deepEqual(found, { overflow: 0, titles: 1, small: [], tiny: [], mint: sample === "today" || sample === "after" || sample === "passed" ? 0 : 1 }, sample);
      }
      await context.close();
    });
  }

  it("works with the keyboard only", async () => {
    const { context, page } = await open("after");
    await heading(page, "How did it go?").focus();
    await page.keyboard.press("Tab");
    assert.ok(await isFocused(button(page, "I passed")));
    await page.keyboard.press("Enter");
    await until(() => isFocused(heading(page, "Well done. You earned it.")), "the title has the focus");
    await page.keyboard.press("Tab");
    assert.ok(await isFocused(page.getByRole("radio", { name: "Yes" })));
    await page.keyboard.press("ArrowRight");
    assert.ok(await page.getByRole("radio", { name: "No", exact: true }).isChecked());
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    assert.ok(await page.getByRole("checkbox").isChecked());
    await context.close();
  });

  it("stays still with reduced motion", async () => {
    const { context, page } = await open("passed", { reducedMotion: "reduce" });
    await page.getByRole("radio", { name: "Yes" }).check();
    await saved(page);
    assert.equal(await page.evaluate(() => document.getAnimations().filter(({ effect }) => effect.target?.closest(".exam-day")).length), 0);
    await context.close();
  });

  it("axe finds nothing", async () => {
    const { context, page } = await open("before", PHONE);
    for (const sample of SAMPLES) {
      await go(page, `sample=${sample}`);
      await page.addScriptTag({ path: AXE });
      const problems = await page.evaluate(async () => {
        const { violations } = await window.axe.run(".exam-day");
        return violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 120)}`);
      });
      assert.deepEqual(problems, [], sample);
    }
    await context.close();
  });
});
