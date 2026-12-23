// End-to-end checks for the 404, error, offline and maintenance states (screen 16).
// Not part of `npm test`: it needs a running site and Playwright, which the project does not install.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/errors.e2e.mjs
// The maintenance tests need a second server (skipped without it):
//   MAINTENANCE='{"on":true,"endsAt":"<two hours ahead, ISO UTC>"}' MAINTENANCE_BYPASS=team-secret-0123456789 npx next start -p 3001
//   MAINT_URL=http://localhost:3001
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";
import { CHECK_KEY, finishedSession, SLUG } from "./check-fixture.mjs";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MAINT = process.env.MAINT_URL;
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 740 };
const BROKEN = `${BASE}/dev/broken`;
const CHECK = `${BASE}/exams/${SLUG}/check`;
const OFFLINE = "You're offline. Your answers are kept and will be checked when you're back.";
const NEVER = /oops|uh-oh|whoops|your fault|you broke|internal server error|\b50[03]\b|secret (server|browser) detail|\bat \w+ \(/i;

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function open(url, { viewport = DESKTOP, reducedMotion = "reduce", init, ...options } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion, isMobile: viewport.width < 768, hasTouch: viewport.width < 768, ...options });
  const page = await context.newPage();
  if (init) await page.addInitScript(init);
  const response = await page.goto(url, { waitUntil: options.javaScriptEnabled === false ? "load" : "networkidle" });
  return { context, page, response };
}

const visibleText = (page) => page.locator("body").innerText();
const box = (page, selector) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().toJSON());
const axe = async (page) => {
  await page.addScriptTag({ path: AXE });
  const { violations } = await page.evaluate(() => window.axe.run());
  return violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes[0].html}`);
};
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

describe("404", { concurrency: 4 }, () => {
  test("an unknown URL: 404, noindex, one h1 that isn't focused, and three ways on", async () => {
    const { context, page, response } = await open(`${BASE}/nope`);
    assert.equal(response.status(), 404);
    assert.equal(await page.title(), "Page not found | Readyline");
    assert.match(await page.locator('meta[name="robots"]').first().getAttribute("content"), /noindex/);
    assert.deepEqual(await page.locator("h1").allInnerTexts(), ["This page isn't here."]);
    assert.equal(await page.evaluate(() => document.activeElement === document.body), true);
    const links = await page.locator(".status a").evaluateAll((all) => all.map((a) => [a.textContent, a.getAttribute("href")]));
    assert.deepEqual(links, [["Go to the exams", "/exams"], ["Home", "/"], ["Study guides", "/exams"]]);
    assert.equal(await page.locator(".status-lcd").getAttribute("aria-hidden"), "true");
    assert.equal(await page.locator("header.nav, .nav").count() > 0 && (await page.locator("footer").count()), 1);
    assert.doesNotMatch(await visibleText(page), NEVER);
    assert.deepEqual(await axe(page), []);
    await context.close();
  });

  test("an unknown exam: a real 404, complete without JavaScript, and listed by path only", async () => {
    const slug = `gone-${Date.now()}`;
    const { context, page, response } = await open(`${BASE}/exams/${slug}/guide?email=a@example.com`, { javaScriptEnabled: false });
    assert.equal(response.status(), 404);
    assert.ok(await page.getByRole("heading", { name: "This page isn't here." }).isVisible());
    await page.goto(`${BASE}/dev/missing-exam-slugs`);
    const row = page.locator("tr", { hasText: slug });
    assert.match(await row.innerText(), new RegExp(`^/exams/${slug}/guide\\s+1\\s`));
    await context.close();
  });

  test("sizes from the brief, on a desktop and a phone, and at 200% zoom", async () => {
    const { context, page } = await open(`${BASE}/nope`);
    const lcd = await box(page, ".status-lcd");
    assert.deepEqual([lcd.width, lcd.height], [200, 96]);
    assert.equal(await page.locator(".sky-quiet [data-cloud]:visible").count(), 4);
    assert.equal((await box(page, ".status-primary")).height, 56);
    for (const link of await page.locator(".status-links a").all()) assert.ok((await link.boundingBox()).height >= 44);
    await page.setViewportSize({ width: 720, height: 450 }); // 200% zoom of 1440 x 900
    assert.ok(await noSideways(page));
    await context.close();

    const phone = await open(`${BASE}/nope`, { viewport: PHONE });
    const small = await box(phone.page, ".status-lcd");
    assert.deepEqual([small.width, small.height], [160, 76]);
    assert.equal(await phone.page.locator(".sky-quiet [data-cloud]:visible").count(), 2);
    assert.equal((await box(phone.page, ".status-primary")).width, 335);
    assert.ok(await noSideways(phone.page));
    await phone.context.close();
  });

  test("the LCD's font loads, and the power-on runs only when motion is welcome", async () => {
    const { context, page } = await open(`${BASE}/nope`);
    assert.ok(await page.evaluate(() => [...document.fonts].some((font) => /dseg/i.test(font.family) && font.status === "loaded")));
    assert.equal(await page.locator(".status-lcd-value").evaluate((el) => getComputedStyle(el).animationName), "none");
    await context.close();
    const moving = await open(`${BASE}/nope`, { reducedMotion: "no-preference" });
    assert.deepEqual(
      await moving.page.locator(".status-lcd-value").evaluate((el) => [getComputedStyle(el).animationDuration, getComputedStyle(el).animationIterationCount]),
      ["0.12s", "1"],
    );
    await moving.context.close();
  });
});

describe("error", { concurrency: 4 }, () => {
  const breakIt = (page) => page.getByRole("button", { name: "Break this page" }).click();

  test("a crash in the browser: the page says so inside the header, tells the server, and Try again mends it", async () => {
    const { context, page } = await open(BROKEN);
    const told = page.waitForRequest(/\/api\/client-errors$/);
    await breakIt(page);
    const heading = page.getByRole("heading", { name: "Something went wrong on our side." });
    await heading.waitFor();
    assert.ok(await heading.evaluate((el) => el === document.activeElement));
    assert.equal(await page.title(), "Something went wrong | Readyline");
    assert.ok(await page.getByText("Your answers are safe.").isVisible());
    const sent = (await told).postDataJSON();
    await page.getByText(`Ref: ${sent.errorRef}`).waitFor();
    assert.match(sent.errorRef, /^[0-9a-f]{6}$/);
    assert.match(sent.message, /secret browser detail/);
    assert.equal(sent.route, "/dev/broken");
    assert.ok(await page.locator(".nav").first().isVisible());
    assert.doesNotMatch(await visibleText(page), NEVER);
    assert.doesNotMatch(await page.locator(".status").innerHTML(), /secret/);
    assert.deepEqual(await axe(page), []);
    await page.evaluate(() => document.documentElement.removeAttribute("data-broken"));
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByRole("heading", { name: "All fine" }).waitFor();
    assert.equal(await page.title(), "Broken on purpose (dev)");
    await context.close();
  });

  test("a server error: the ref is worked out from the digest, nothing is leaked, and Try again fetches again", async () => {
    const { context, page } = await open(BROKEN, { extraHTTPHeaders: { "x-break": "1" } });
    await page.getByText(/^Ref: [0-9a-f]{6}$/).waitFor();
    assert.doesNotMatch(await visibleText(page), NEVER);
    assert.doesNotMatch(await page.locator(".status").innerHTML(), /secret/);
    await context.setExtraHTTPHeaders({});
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByRole("heading", { name: "All fine" }).waitFor();
    await context.close();
  });

  test("after two failed tries, support is offered with only the ref in the subject", async () => {
    const { context, page } = await open(BROKEN);
    await breakIt(page);
    const support = page.getByRole("link", { name: "Email support" });
    for (const isOffered of [false, false, true]) {
      await page.getByText(/^Ref: /).waitFor();
      await page.getByRole("button", { name: "Try again" }).waitFor();
      assert.equal((await support.count()) === 1, isOffered);
      if (!isOffered) {
        await page.getByRole("button", { name: "Try again" }).click();
        await page.waitForTimeout(700);
      }
    }
    assert.match(await support.getAttribute("href"), /^mailto:[^?]+\?subject=Readyline%20error%20[0-9a-f]{6}$/);
    await context.close();
  });

  test("the root error page stands alone: its own document, styles and way to reload", async () => {
    const { context, page } = await open(BROKEN, {
      // The error page itself fails too (React tries it three times), so the root one takes over.
      init: () => {
        const real = window.encodeURIComponent;
        let left = 3;
        window.encodeURIComponent = (value) => {
          if (left > 0 && String(value).startsWith("Readyline error")) {
            left--;
            throw new Error("Broken on purpose: secret browser detail");
          }
          return real(value);
        };
      },
    });
    await breakIt(page);
    await page.getByRole("heading", { name: "Something went wrong on our side." }).waitFor();
    await page.locator("html[lang=en] > body > main > .status").waitFor();
    assert.equal(await page.locator(".nav, footer").count(), 0);
    assert.match(await page.locator("head").innerHTML(), /@font-face/);
    assert.equal(await page.locator(".status-lcd").evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(185, 196, 166)");
    assert.doesNotMatch(await visibleText(page), NEVER);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/global-error.png` });
    const reload = page.waitForNavigation();
    await page.getByRole("button", { name: "Try again" }).click();
    await reload;
    await page.getByRole("heading", { name: "All fine" }).waitFor();
    await context.close();
  });
});

describe("your answers are safe", { concurrency: 4 }, () => {
  const answerFirst = async (page) => {
    await page.locator(".check-stage .qc-option-hit").first().click();
    await page.getByRole("button", { name: "Check answer" }).click();
  };
  const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), CHECK_KEY);

  test("the check crashes after an answer: the answer is still there", async () => {
    const { context, page } = await open(CHECK, {
      init: () => {
        const title = Object.getOwnPropertyDescriptor(Document.prototype, "title");
        Object.defineProperty(document, "title", {
          configurable: true,
          get: () => title.get.call(document),
          set(value) {
            if (value.startsWith("Question 2") && !sessionStorage.getItem("crashed")) {
              sessionStorage.setItem("crashed", "1");
              throw new Error("Broken on purpose");
            }
            title.set.call(document, value);
          },
        });
      },
    });
    await answerFirst(page);
    await page.locator(".check-stage .qc-verdict").waitFor();
    await page.getByRole("button", { name: /Next question/ }).first().click();
    await page.getByText("Your answers are safe.").waitFor();
    assert.equal(Object.keys((await saved(page)).answers).length, 1);
    await page.getByRole("button", { name: "Try again" }).click();
    await page.locator(".check-stage .qc-card").waitFor();
    assert.equal(Object.keys((await saved(page)).answers).length, 1);
    await context.close();
  });

  test("closed while an answer was on its way: it's kept, and checked on the next visit", async () => {
    const { context, page } = await open(CHECK);
    await page.route(/\/answer$/, () => {}); // never answers
    await answerFirst(page);
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).pending, CHECK_KEY);
    await page.unrouteAll({ behavior: "ignoreErrors" });
    await page.reload({ waitUntil: "networkidle" });
    await page.locator(".check-stage .qc-verdict").waitFor();
    const { answers, pending } = await saved(page);
    assert.equal(Object.keys(answers).length, 1);
    assert.equal(pending, undefined);
    await context.close();
  });

  test("kept, but it can't be sent yet: the card shows the choice with Try again; a new choice replaces it", async () => {
    const { context, page } = await open(CHECK);
    await page.route(/\/answer$/, (route) => route.fulfill({ status: 500, body: "{}" }));
    await answerFirst(page);
    await page.getByText("Couldn't check your answer.").waitFor();
    await page.reload({ waitUntil: "networkidle" });
    await page.getByText("Couldn't check your answer.").waitFor();
    assert.equal(await page.locator(".check-stage [aria-checked=true]").count(), 1, "the choice is shown");
    assert.ok((await saved(page)).pending);
    await page.locator(".check-stage .qc-option-hit").nth(1).click();
    await page.waitForFunction((key) => !JSON.parse(localStorage.getItem(key)).pending, CHECK_KEY);
    await page.unroute(/\/answer$/);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.locator(".check-stage .qc-verdict").count(), 0, "never sent without Check");
    await context.close();
  });

  test("the first try got through but its reply was lost: the stored choice is shown, not the changed one", async () => {
    const { context, page } = await open(CHECK);
    let isFirst = true;
    await page.route(/\/answer$/, async (route) => {
      if (!isFirst) return route.continue();
      isFirst = false;
      await route.fetch(); // the server stores it
      await route.fulfill({ status: 500, body: "{}" });
    });
    await answerFirst(page);
    await page.getByText("Couldn't check your answer.").waitFor();
    await page.locator(".check-stage .qc-option-hit").nth(1).click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.locator(".check-stage .qc-verdict").waitFor();
    const { answers } = await saved(page);
    const [answer] = Object.values(answers);
    const shown = await page.locator(".check-stage").innerHTML();
    assert.equal(answer.selected.length, 1);
    assert.equal(answer.correct, answer.result.correctOptionIds.includes(answer.selected[0]));
    assert.match(shown, /your answer/);
    const labels = await page.locator(".check-stage [aria-label*='your answer']").evaluateAll((all) => all.map((el) => el.getAttribute("aria-label")));
    if (labels.length) assert.match(labels[0], /^A,/);
    await context.close();
  });
});

describe("offline", { concurrency: 4 }, () => {
  const bar = (page) => page.locator(".offline");
  const openBar = ".offline[data-open] .offline-bar";

  test("the check: a bar under the header after a second, content pushed down, then Back online and one send", async () => {
    const { context, page } = await open(CHECK);
    const before = await box(page, ".check-main");
    const calls = [];
    page.on("request", (request) => /\/answer$|\/api\/health$/.test(request.url()) && calls.push(`${request.method()} ${request.url().split("/").at(-1)}`));
    await context.setOffline(true);
    await page.waitForTimeout(500);
    assert.equal(await page.locator(openBar).count(), 0, "a short blip shows nothing");
    await page.locator(openBar).waitFor();
    assert.equal((await bar(page).innerText()).trim(), OFFLINE);
    assert.equal(await bar(page).getAttribute("role"), "status");
    const [header, shown, content] = [await box(page, ".check-bar"), await box(page, openBar), await box(page, ".check-main")];
    assert.equal(shown.top, header.bottom);
    assert.equal(shown.width, DESKTOP.width);
    assert.equal(shown.height, 44);
    assert.equal(content.top, before.top + 44);
    assert.deepEqual(await axe(page), []);

    await page.locator(".check-stage .qc-option-hit").first().click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.waitForTimeout(300);
    assert.deepEqual(calls, [], "nothing is sent while offline");
    await context.setOffline(false);
    await page.getByText("Back online", { exact: true }).waitFor();
    const at = Date.now();
    await page.locator(".check-stage .qc-verdict").waitFor();
    await page.locator(openBar).waitFor({ state: "detached" });
    assert.ok(Date.now() - at > 1500 && Date.now() - at < 3500, `closed after ${Date.now() - at} ms`);
    await page.locator(".offline-bar").waitFor({ state: "detached" });
    assert.deepEqual(calls, ["HEAD health", "POST answer"]);
    await context.close();
  });

  test("the browser says online but the server doesn't answer: still offline", async () => {
    const { context, page } = await open(CHECK);
    await context.setOffline(true);
    await page.locator(openBar).waitFor();
    await page.route(/\/api\/health$/, (route) => route.abort());
    await context.setOffline(false);
    await page.waitForTimeout(1000);
    assert.equal((await bar(page).innerText()).trim(), OFFLINE);
    await page.unroute(/\/api\/health$/);
    await page.getByText("Back online", { exact: true }).waitFor({ timeout: 8000 }); // the next try, 5 s later
    await context.close();
  });

  test("the result: under the fixed header, and a waiting report goes once", async () => {
    const session = JSON.stringify(finishedSession());
    const { context, page } = await open(BASE, {});
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [CHECK_KEY, session]);
    await page.goto(`${CHECK}/result`, { waitUntil: "networkidle" });
    const before = await box(page, "main h1");
    await context.setOffline(true);
    await page.locator(openBar).waitFor();
    assert.equal((await box(page, openBar)).top, 64);
    assert.equal((await box(page, "main h1")).top, before.top + 44);
    await page.evaluate(() => scrollTo(0, 500));
    assert.equal((await box(page, openBar)).top, 64, "it stays under the header");
    const reports = [];
    page.on("request", (request) => /\/api\/reports$/.test(request.url()) && reports.push(request.postDataJSON().reportId));
    const reportId = "11111111-1111-4111-8111-111111111111";
    await page.evaluate((id) => {
      const payload = { reportId: id, kind: "question", ref: "#NOPE-0000", version: "1", reason: "other", text: "x", pageUrl: "/", sentAt: new Date().toISOString() };
      localStorage.setItem("rl:report-queue", JSON.stringify([{ payload, tries: 1, nextAt: 0 }]));
    }, reportId);
    await context.setOffline(false);
    await page.getByText("Back online", { exact: true }).waitFor();
    await page.locator(".offline-bar").waitFor({ state: "detached" });
    assert.deepEqual(reports, [reportId]);
    await context.close();
  });

  test("the plan has the bar; the exam page never does; phones wrap it", async () => {
    const { context, page } = await open(`${BASE}/exams/${SLUG}/plan`, { viewport: PHONE });
    await context.setOffline(true);
    await page.locator(openBar).waitFor();
    const { height, width } = await box(page, openBar);
    assert.ok(height > 60 && height < 70, `two lines: ${height}`);
    assert.equal(width, PHONE.width);
    assert.ok(await noSideways(page));
    await context.close();
    const exam = await open(`${BASE}/exams/${SLUG}`);
    assert.equal(await exam.page.locator(".offline").count(), 0);
    await exam.context.close();
  });

  test("the guide: only once an answer is waiting, and the answer survives leaving", async () => {
    const { context, page } = await open(`${BASE}/exams/${SLUG}/guide/application-development`);
    await context.setOffline(true);
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(openBar).count(), 0);
    const card = page.locator(".gs-check").first();
    await card.locator(".qc-option-hit").first().click();
    await card.getByRole("button", { name: "Check answer" }).click();
    await page.locator(openBar).waitFor();
    await page.goto("about:blank");
    await context.setOffline(false);
    await page.goto(`${BASE}/exams/${SLUG}/guide/application-development`); // "networkidle" never comes: a prefetch from the cache
    await card.locator(".qc-verdict").waitFor();
    await context.close();
  });
});

describe("maintenance", { concurrency: 4, skip: !MAINT && "set MAINT_URL" }, () => {
  test("every page: 503 with the page, at its own address, with the time in the viewer's zone", async () => {
    const { context, page, response } = await open(`${MAINT}/exams/${SLUG}`, { timezoneId: "Asia/Karachi" });
    assert.equal(response.status(), 503);
    const retryAfter = Number(response.headers()["retry-after"]);
    assert.ok(retryAfter > 0 && retryAfter <= 7200);
    assert.equal(new URL(page.url()).pathname, `/exams/${SLUG}`);
    assert.equal(await page.title(), "Updating | Readyline");
    assert.ok(await page.getByRole("heading", { name: "We're updating Readyline." }).isVisible());
    const back = new Date(Math.ceil((Date.now() + retryAfter * 1000) / 60_000) * 60_000);
    const near = [back, new Date(back - 60_000)].map((at) => at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }));
    const line = await page.locator(".status-line").innerText();
    assert.ok(near.some((time) => line === `We expect to be back by ${time}, your time.`), line);
    assert.equal(await page.locator("progress, [role=progressbar], [role=timer]").count(), 0);
    assert.doesNotMatch(await visibleText(page), NEVER);
    assert.deepEqual(await axe(page), []);
    const again = page.waitForNavigation();
    await page.getByRole("link", { name: "Try again" }).click();
    assert.equal((await again).status(), 503);
    await context.close();
  });

  test("without JavaScript the time is in UTC", async () => {
    const { context, page } = await open(MAINT, { javaScriptEnabled: false });
    assert.match(await page.locator(".status-line").innerText(), /^We expect to be back by \d\d:\d\d UTC\.$/);
    await context.close();
  });

  test("the health check answers, APIs refuse in JSON, and the team's cookie passes", async () => {
    const context = await browser.newContext();
    assert.equal((await context.request.get(`${MAINT}/api/health`)).status(), 204);
    const api = await context.request.post(`${MAINT}/api/reports`, { data: {} });
    assert.equal(api.status(), 503);
    assert.equal((await api.json()).success, false);
    await context.addCookies([{ name: "readyline_bypass", value: "team-secret-0123456789", url: MAINT }]);
    assert.equal((await context.request.get(`${MAINT}/exams`)).status(), 200);
    await context.close();
  });

  test("off: the maintenance page itself isn't here", async () => {
    const context = await browser.newContext();
    assert.equal((await context.request.get(`${BASE}/maintenance`)).status(), 404);
    await context.close();
  });
});
