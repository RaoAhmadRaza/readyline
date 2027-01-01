// End-to-end checks for the home screen (screen 30). Needs a running dev site (`/dev/sign-in` and `?state=`) and Playwright:
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/home-screen.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 667 };
const B2C = "/exams/b2c-commerce-developer";
/** Each state's main heading, and its one mint button if it has one. */
const STATES = {
  day: ["45 minutes today.", "Start reviews"],
  progress: ["36 minutes left today.", "Start practice"],
  free: ["30 minutes today.", "Start reviews"],
  missed: ["45 minutes today.", "Start reviews"],
  unfinished: ["45 minutes today.", "Start reviews"],
  done: ["Done for today."],
  rest: ["Nothing planned today. Enjoy it."],
  first: ["Start here: your first practice set.", "Start practice"],
  ready: ["Ready. Book your exam.", "Get ready for exam day"],
  mock: ["Mock 2 is running.", "Go back to it"],
  "mock-ended": ["Mock 2 has ended.", "Go to your result"],
  "exam-day": ["Today. You've done the work."],
  after: ["How did it go?"],
  "no-plan": ["You don't have a plan yet.", "Set up your plan"],
  ended: ["Your access ended."],
};

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open({ viewport = DESKTOP, signIn = "sample", ...options } = {}) {
  const isPhone = viewport.width < 700;
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", locale: "en-GB", isMobile: isPhone, hasTouch: isPhone, ...options });
  if (options.javaScriptEnabled !== false) {
    await ctx.addInitScript(() => {
      window.__cls = 0;
      window.__fresh = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
      new MutationObserver((changes) => {
        for (const { target } of changes) if ("fresh" in target.dataset && target.dataset.task) window.__fresh.push(target.dataset.task);
      }).observe(document, { attributes: true, attributeFilter: ["data-fresh"], subtree: true });
    });
  }
  if (signIn === "sample") await ctx.request.get(`${BASE}/dev/sign-in`, { maxRedirects: 0 });
  if (signIn === "new") {
    const sent = await ctx.request.post(`${BASE}/api/auth/email-link`, { data: { email: `home-${randomUUID()}@example.com`, intent: "log-in" } });
    await ctx.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|prerender/i.test(message.text())) errors.push(message.text());
  });
  return { ctx, page, errors };
}

const go = (page, path) => page.goto(BASE + path, { waitUntil: "networkidle" });
const see = (page, state) => go(page, `/home?state=${state}`);
const title = (page) => page.locator("h1");
const mint = (page) => page.locator(".hs-button:not(.hs-button-line)");
const words = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();

async function scan(page) {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const { violations } = await window.axe.run({ exclude: ["[data-base-ui-focus-guard]", "nextjs-portal"] }, { resultTypes: ["violations"] });
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
  });
}

describe("home screen", { concurrency: 4 }, () => {
  test("a normal day: date, tasks, rules, weak sections, next mock", async () => {
    const { ctx, page, errors } = await open();
    await see(page, "day");
    assert.equal(await words(page.locator(".hs-date")), "Thursday 14 January · 10 days to your exam");
    const tasks = page.locator("[data-task]");
    assert.equal(await tasks.count(), 3);
    assert.match(await words(tasks.nth(1)), /Practise.*20 Setup questions.*30 min/);
    const ready = page.getByRole("region", { name: "Am I ready?" });
    assert.match(await words(ready), /Not yet\. One good mock so far\..*Not yet · 46, one more to go.*0 repeated.*Checked after mock 2.*4 days ago/);
    const weak = page.getByRole("region", { name: "What is still weak" }).getByRole("listitem");
    assert.equal(await weak.count(), 4);
    assert.match(await words(weak.first()), /Setup.*57%.*Under 60%.*Early estimate.*about 3 marks.*Practise Setup/);
    assert.match(await words(weak.nth(3)), /86%.*about 1 mark$/);
    assert.match(await words(page.getByRole("link", { name: /Next mock/ })), /Mock 2 · Saturday 16 January/);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test("every state: its heading, one h1, at most one mint button, and no link to a missing page", async () => {
    const { ctx, page, errors } = await open();
    const links = new Set();
    for (const [state, [heading, button]] of Object.entries(STATES)) {
      await see(page, state);
      assert.equal(await title(page).count(), 1, state);
      assert.equal(await words(title(page)), heading, state);
      assert.deepEqual(await mint(page).allInnerTexts(), button ? [button] : [], state);
      for (const href of await page.locator("main a").evaluateAll((all) => all.map((a) => a.getAttribute("href")))) links.add(href.split("#")[0]);
    }
    assert.ok(links.size > 10);
    for (const href of links) assert.equal((await ctx.request.get(BASE + href)).status(), 200, href);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test("the guide topic of the reading task exists on its page", async () => {
    const { ctx, page } = await open();
    await see(page, "day");
    const href = await page.locator("[data-task] a", { hasText: "Read" }).getAttribute("href");
    await go(page, href);
    assert.equal(await page.locator(`[id="${href.split("#")[1]}"]`).count(), 1);
    await ctx.close();
  });

  test("a finished task: its tick is drawn once, and the next task gets the button", async () => {
    const { ctx, page } = await open({ reducedMotion: "no-preference" });
    const fresh = () => page.evaluate(() => [...new Set(window.__fresh)]);
    await see(page, "progress");
    assert.deepEqual(await fresh(), [], "the first look only remembers");
    await page.evaluate(() => sessionStorage.clear());
    await see(page, "day");
    await see(page, "progress");
    assert.deepEqual(await fresh(), ["0-reviews"]);
    assert.equal(await words(mint(page)), "Start practice");
    await page.waitForFunction(() => !document.querySelector("main [data-fresh]"));
    await page.reload({ waitUntil: "networkidle" });
    assert.deepEqual(await fresh(), []);
    await ctx.close();
  });

  test("the moved-work line closes, stays closed and doesn't make the page jump", async () => {
    const { ctx, page } = await open();
    await see(page, "missed");
    const line = page.getByText("We moved Tuesday's work to Saturday.");
    await line.waitFor();
    await page.getByRole("button", { name: "Close this message" }).press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1");
    await page.waitForFunction(() => document.querySelector(".hs-notice-slot").getBoundingClientRect().height === 0);
    const html = await (await ctx.request.get(`${BASE}/home?state=missed`)).text();
    assert.ok(!html.includes("We moved Tuesday"), "the server already leaves it out");
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await line.count(), 0);
    assert.ok((await page.evaluate(() => window.__cls)) < 0.1);
    await ctx.close();
  });

  test("the day after: three answers, and closing the question keeps it closed", async () => {
    const { ctx, page } = await open();
    await see(page, "after");
    assert.deepEqual(await page.locator(".hs-answers a").evaluateAll((all) => all.map((a) => a.getAttribute("href"))), [
      `${B2C}/exam-day?answer=passed`,
      `${B2C}/exam-day?answer=not-this-time`,
      `${B2C}/exam-day?answer=not-yet`,
    ]);
    await page.getByRole("button", { name: "Close this question" }).click();
    assert.equal(await words(title(page)), "Your exam date has passed.");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Your exam date has passed.");
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await words(title(page)), "Your exam date has passed.");
    assert.equal(await page.getByRole("link", { name: "Change my exam date" }).getAttribute("href"), `${B2C}/my-plan`);
    await ctx.close();
  });

  test("a running mock counts down and says when it has ended", async () => {
    const { ctx, page } = await open();
    await page.clock.install();
    await see(page, "mock");
    const time = page.locator(".hs-live");
    assert.match(await time.innerText(), /^48:(12|11|10|0\d) left\.$/);
    await page.clock.fastForward("43:20");
    assert.match(await time.innerText(), /^04:\d\d left\.$/);
    assert.equal(await page.locator("main [role=status]").innerText(), "5 minutes left in mock 2.");
    await page.clock.fastForward("05:00");
    assert.equal(await words(title(page)), "Mock 2 has ended.");
    assert.equal(await words(mint(page)), "Go to your result");
    await ctx.close();
  });

  test("coming back to a running mock never shows more time than is left", async () => {
    const { ctx, page } = await open();
    await page.clock.install();
    await see(page, "mock");
    await page.getByRole("link", { name: "Mocks" }).filter({ visible: true }).first().click();
    await page.waitForURL(/\/mocks$/);
    await page.clock.fastForward("10:00");
    // Offline, the page stays and has only its own count to go by.
    await ctx.setOffline(true);
    await page.goBack();
    const time = page.locator(".hs-live").filter({ visible: true });
    await time.waitFor();
    await page.clock.runFor(3000);
    assert.match(await time.innerText(), /^3[78]:\d\d left\.$/);
    const read = page.waitForRequest((request) => new URL(request.url()).pathname === "/home");
    await ctx.setOffline(false);
    await read;
    await ctx.close();
  });

  test("a real running mock leads the page, whatever the day", async () => {
    const { ctx, page } = await open({ signIn: "new" });
    const { url } = await (await ctx.request.post(`${BASE}/api/mocks`, { data: {} })).json();
    await ctx.addCookies([{ name: "rl_exam", value: B2C.split("/").at(-1), url: BASE }]);
    await go(page, "/home");
    assert.equal(await words(title(page)), "Mock 2 is running.");
    await mint(page).click();
    await page.waitForURL(BASE + url);
    await ctx.close();
  });

  test("a new day while the page is open: it reads the page again", async () => {
    const { ctx, page } = await open();
    await page.clock.install();
    await see(page, "day");
    let reads = 0;
    page.on("request", (request) => (reads += Number(new URL(request.url()).pathname === "/home")));
    await page.clock.fastForward("02:00");
    assert.equal(reads, 0, "not on the same day");
    const read = page.waitForRequest((request) => new URL(request.url()).pathname === "/home");
    await page.clock.fastForward("24:00:00");
    await read;
    await page.waitForTimeout(500);
    assert.equal(reads, 1, "once");
    await ctx.close();
  });

  test("another learner: nothing invented, no sample states, and the menu's exam decides", async () => {
    const { ctx, page } = await open({ signIn: "new" });
    for (const exam of ["b2c-commerce-developer", "agentforce-sales-consultant"]) {
      await ctx.addCookies([{ name: "rl_exam", value: exam, url: BASE }]);
      await see(page, "ready");
      assert.equal(await words(title(page)), "You don't have a plan yet.");
      assert.equal(await mint(page).getAttribute("href"), `/start?exam=${exam}`);
      assert.match(await words(page.locator("main")), /Your first mock answers this\..*Your first practice set starts this\./);
    }
    await ctx.close();
  });

  test("signed out: the login page, then back home", async () => {
    const { ctx, page } = await open({ signIn: "no" });
    await go(page, "/home");
    assert.equal(page.url(), `${BASE}/login?next=%2Fhome`);
    await ctx.close();
  });

  test("a pressed link keeps its look until the next page, and Back brings the page as it was", async () => {
    const { ctx, page } = await open();
    await see(page, "day");
    let release;
    const held = new Promise((resolve) => (release = resolve));
    await page.route(`**${B2C}/reviews**`, async (route) => {
      await held;
      await route.continue();
    });
    await mint(page).click();
    await page.locator(".hs-button:has([data-waiting])").waitFor();
    release();
    await page.waitForURL(`**${B2C}/reviews`);
    await page.goBack();
    await page.waitForFunction(() => document.querySelector(".hs-button")?.checkVisibility() && !document.querySelector(".hs-button [data-waiting]"));
    assert.equal(await words(title(page).filter({ visible: true })), "45 minutes today.");
    await ctx.close();
  });

  test("keyboard: every target is reached in reading order, with a visible ring", async () => {
    const { ctx, page } = await open();
    await see(page, "missed");
    await page.locator("[data-home-title]").focus();
    const seen = [];
    for (let i = 0; i < 9; i++) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() => {
          const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement);
          return `${document.activeElement.getAttribute("href")} ${outlineStyle} ${outlineWidth}`;
        }),
      );
    }
    const at = (href) => `${href} solid 2px`;
    assert.deepEqual(seen.slice(0, 5), [
      at(`${B2C}/reviews`),
      at(`${B2C}/practice?section=setup&size=20`),
      at(`${B2C}/guide/setup#cartridge-paths`),
      at(`${B2C}/mocks/sample-1/result`),
      at(`${B2C}/practice?section=setup`),
    ]);
    assert.equal(seen[8], at(`${B2C}/mocks`));
    await ctx.close();
  });

  test("without JavaScript: everything shows, the time is rounded, and nothing offers to close", async () => {
    const { ctx, page } = await open({ javaScriptEnabled: false, viewport: PHONE });
    await page.goto(`${BASE}/home?state=mock`);
    assert.equal(await words(page.locator(".hs-left-time")), "About 48 minutes left.");
    await page.goto(`${BASE}/home?state=missed`);
    assert.ok(await page.getByText("We moved Tuesday's work to Saturday.").isVisible());
    assert.equal(await page.locator(".hs-close").isVisible(), false);
    assert.ok(await page.locator(".hs-bar-fill").first().isVisible());
    await ctx.close();
  });

  test("reduced motion: nothing moves", async () => {
    const { ctx, page } = await open();
    await page.goto(`${BASE}/home?state=day`);
    assert.equal(await page.evaluate(() => document.querySelector("main").getAnimations({ subtree: true }).length), 0);
    await ctx.close();
  });

  for (const viewport of [PHONE, DESKTOP]) {
    test(`${viewport.width} × ${viewport.height}: the thing to do now is in view without scrolling`, async () => {
      const { ctx, page } = await open({ viewport });
      for (const [state, [, button]] of Object.entries(STATES)) {
        if (!button) continue;
        await see(page, state);
        const box = await mint(page).boundingBox();
        const menu = viewport.width < 700 ? 64 : 0;
        assert.ok(box.y + box.height <= viewport.height - menu, `${state}: ${box.y + box.height}`);
        assert.ok(box.height >= 44);
      }
      await ctx.close();
    });
  }

  // 720 px is a 1440 px screen at 200% zoom.
  for (const width of [320, 375, 720, 768, 1000, 1440]) {
    test(`${width} px: nothing overflows, jumps or fails axe in any state`, async () => {
      const { ctx, page } = await open({ viewport: { width, height: 800 } });
      for (const state of Object.keys(STATES)) {
        await see(page, state);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${state}: sideways`);
        const cut = await page.locator("main :is(a, li, p, dd, dt, h1, h2)").evaluateAll((all) => all.filter((e) => e.checkVisibility() && !e.closest(".sr-only") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.className || e.tagName));
        assert.deepEqual(cut, [], `${state}: cut off`);
        const small = await page.locator("main :is(a, button)").evaluateAll((all) => all.filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
        assert.deepEqual(small, [], `${state}: too small to tap`);
        assert.ok((await page.evaluate(() => window.__cls)) < 0.1, `${state}: jumps`);
        assert.deepEqual(await scan(page), [], state);
      }
      await ctx.close();
    });
  }
});
