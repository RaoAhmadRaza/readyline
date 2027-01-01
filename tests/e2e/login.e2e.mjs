// End-to-end checks for login, the first set-up and the signed-in menu (screen 17).
// Not part of `npm test`: it needs a running dev site (sign-in links come from the dev-only `devLink`) and Playwright.
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/login.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";
import { CHECK_KEY, finishedSession, SLUG } from "./check-fixture.mjs";
import { dateFromToday, seedPlan, TIME_ZONE, WEEK } from "./plan-fixture.mjs";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OTHER = "agentforce-sales-consultant";
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 740 };
const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const SEND = "Send me a sign-in link";
/** The home screen of a learner with a new plan. */
const PLAN_SAVED = "Start here: your first practice set.";

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

const newEmail = (name = "learner") => `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

async function open({ viewport = DESKTOP, ...options } = {}) {
  const isPhone = viewport.width < 700;
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce", timezoneId: TIME_ZONE, locale: "en-GB", isMobile: isPhone, hasTouch: isPhone, ...options });
  if (options.javaScriptEnabled !== false) {
    await ctx.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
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
const pathOf = (page) => page.url().slice(BASE.length);
const focused = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent);

/** Asks for a link as the browser of `page`, so its guest cookie goes along. */
async function linkFor(page, email, next) {
  const response = await page.request.post(`${BASE}/api/auth/email-link`, { data: { email, intent: "log-in", next } });
  assert.equal(response.status(), 202);
  return (await response.json()).devLink;
}
const signInAsSample = (page, next = "/home") => go(page, `/dev/sign-in?next=${encodeURIComponent(next)}`);

/** A finished check on the server and on the device, as the real check leaves it: 0 of 10, all "I don't know". */
async function doCheck(page, answered = 10) {
  await go(page, "/exams");
  await page.evaluate(
    async ({ exam, key, answered }) => {
      const post = (path, body) =>
        fetch(`/api/check/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
      const session = await post("start", { exam });
      const answers = {};
      for (const questionId of session.order.slice(0, answered)) {
        await post(`${session.id}/answer`, { questionId, selected: [], dontKnow: true, timeMs: 1000 });
        answers[questionId] = { correct: false, dontKnow: true, selected: [], at: new Date().toISOString() };
      }
      if (answered === session.order.length) await post(`${session.id}/finish`, {});
      localStorage.setItem(key, JSON.stringify({ ...session, answers, status: answered === session.order.length ? "finished" : "in_progress" }));
    },
    { exam: SLUG, key: CHECK_KEY, answered },
  );
}

async function fillPlan(page) {
  await page.getByLabel("When is your exam?").fill(dateFromToday(34));
  const isPhone = page.viewportSize().width < 700;
  for (const [day, minutes] of Object.entries(WEEK)) {
    if (isPhone) {
      await page.locator(`[data-day="${day}"] select`).selectOption(String(minutes));
    } else {
      const name = minutes === 120 ? "120 minutes or more" : `${minutes} minutes`;
      await page.getByRole("radiogroup", { name: DAY_NAMES[day], exact: true }).getByRole("radio", { name, exact: true }).check();
    }
  }
}

/** Without Base UI's focus guards: they are hidden, and send the focus on when Tab reaches them. */
async function scan(page) {
  await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const { violations } = await window.axe.run({ exclude: ["[data-base-ui-focus-guard]"] }, { resultTypes: ["violations"] });
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
  });
}
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

describe("login", { concurrency: 4 }, () => {
  test("a guest's check: login → set-up → home, with the check in the account", async () => {
    const { ctx, page, errors } = await open();
    await doCheck(page);
    await go(page, "/login");
    assert.match(await page.locator("[data-login-saved]").innerText(), /Your check is safe: 0 of 10\.\s+It moves into your account\./);
    let link;
    await page.route("**/api/auth/email-link", async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      link = json.devLink;
      await route.fulfill({ response, json });
    });
    await page.getByLabel("Email").fill(newEmail("ahmed"));
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { name: "Check your email." }).waitFor();
    assert.equal(await focused(page), "Check your email.");
    await go(page, link.slice(BASE.length));
    assert.equal(pathOf(page), `/start?exam=${SLUG}&migrated=check`);
    assert.ok(await page.getByRole("radio", { name: /B2C Commerce Developer/ }).isChecked(), "the check's exam is chosen");
    assert.equal(await page.locator(".plan-reveal[data-open] .start-no-check").count(), 0);
    await fillPlan(page);
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.getByText("Your check and plan are here.").waitFor();
    assert.equal(pathOf(page), "/home#plan");
    assert.equal(await page.locator(".hs-page h1").innerText(), PLAN_SAVED);
    assert.match(await page.locator(".hs-date").innerText(), /34 days to your exam/);
    assert.match(await page.locator(".hs-page").innerText(), /From your check\. An early estimate\./);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((key) => /^rl:(check|plan)/.test(key))), []);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.getByText("Your check and plan are here.").count(), 0, "once");
    await go(page, "/start");
    assert.equal(pathOf(page), "/home", "set-up isn't offered again");
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test("a link opened on another device leaves that device's own check alone", async () => {
    const [laptop, phone] = [await open(), await open({ viewport: PHONE })];
    await doCheck(laptop.page);
    await doCheck(phone.page);
    const link = await linkFor(laptop.page, newEmail());
    await go(phone.page, link.slice(BASE.length));
    await phone.page.getByRole("button", { name: "Continue" }).click();
    await phone.page.waitForURL(`${BASE}/start?exam=${SLUG}`);
    assert.ok(await phone.page.evaluate((key) => localStorage.getItem(key), CHECK_KEY), "the phone's check never moved, so it stays");
    await phone.page.waitForLoadState("networkidle"); // a date typed before the scripts are there is lost
    await fillPlan(phone.page);
    await phone.page.getByRole("button", { name: "Make my plan" }).click();
    await phone.page.waitForURL(`${BASE}/home#plan`);
    const left = await phone.page.evaluate(() => Object.keys(localStorage).filter((key) => /^rl:(check|plan)/.test(key)));
    assert.deepEqual(left, [CHECK_KEY], "only the draft goes");
    await Promise.all([laptop.ctx.close(), phone.ctx.close()]);
  });

  test("in another browser the link asks first: a scanner can't use it up, and the page names the account", async () => {
    const [mine, other] = [await open(), await open({ viewport: PHONE })];
    const email = newEmail();
    const link = await linkFor(mine.page, email);
    const scanned = await other.page.request.get(link);
    assert.equal(scanned.status(), 200);
    assert.deepEqual((await other.ctx.cookies()).filter(({ name }) => name === "rl_session"), [], "opening it logs nobody in");
    await go(other.page, link.slice(BASE.length));
    assert.ok(await other.page.getByRole("heading", { level: 1, name: "Is this you?" }).isVisible());
    assert.ok(await other.page.getByText(email).isVisible());
    assert.ok(await fits(other.page));
    assert.deepEqual(await scan(other.page), []);
    await other.page.getByRole("button", { name: "Continue" }).dblclick();
    await other.page.waitForURL(`${BASE}/start`);
    await go(mine.page, link.slice(BASE.length));
    assert.equal(pathOf(mine.page), "/auth/link-expired", "used once");
    await other.page.goto(link.replace("/callback", "/confirm"));
    await other.page.waitForURL(`${BASE}/auth/link-expired`);
    assert.deepEqual([...mine.errors, ...other.errors], []);
    await Promise.all([mine.ctx.close(), other.ctx.close()]);
  });

  test("Continue works without JavaScript, but not from another site", async () => {
    const [mine, other] = [await open(), await open({ javaScriptEnabled: false })];
    const link = await linkFor(mine.page, newEmail());
    const token = new URL(link).searchParams.get("token");
    const forged = await other.page.request.post(`${BASE}/auth/callback`, { form: { token }, headers: { Origin: "https://evil.example" }, maxRedirects: 0 });
    assert.equal(forged.status(), 403);
    await other.page.goto(link);
    await other.page.getByRole("button", { name: "Continue" }).click();
    await other.page.waitForURL(`${BASE}/start`);
    await Promise.all([mine.ctx.close(), other.ctx.close()]);
  });

  test("another site's form can't ask for a link", async () => {
    const { ctx, page } = await open();
    const form = { headers: { "Content-Type": "text/plain" }, data: JSON.stringify({ email: newEmail(), intent: "log-in" }) };
    assert.equal((await page.request.post(`${BASE}/api/auth/email-link`, form)).status(), 400);
    await ctx.close();
  });

  test("Check your email: offline says so, and a resend can't undo a change of email", async () => {
    const { ctx, page } = await open();
    await page.clock.install();
    await go(page, "/login");
    await page.getByLabel("Email").fill(newEmail());
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { name: "Check your email." }).waitFor();
    await ctx.setOffline(true);
    await page.clock.runFor(2000);
    await page.locator(".login-sent .login-offline").waitFor();
    await ctx.setOffline(false);
    await page.clock.runFor(31_000);
    let release;
    const held = new Promise((resolve) => (release = resolve));
    await page.route("**/api/auth/email-link", async (route) => {
      await held;
      await route.continue();
    });
    await page.getByRole("button", { name: "Send again" }).click();
    await page.getByRole("link", { name: "Use a different email" }).click();
    assert.ok(await page.getByRole("heading", { name: "Check your email." }).isVisible(), "waits for the reply");
    release();
    await ctx.close();
  });

  test("a guest's plan: login → home with the message, which can be closed", async () => {
    const { ctx, page } = await open();
    await seedPlan(page, BASE);
    await go(page, "/login");
    assert.match(await page.locator("[data-login-saved]").innerText(), /Your check and plan are safe\.\s+They move into your account\./);
    await go(page, (await linkFor(page, newEmail())).slice(BASE.length));
    assert.equal(pathOf(page), "/home#plan");
    const toast = page.getByText("Your check and plan are here.");
    await toast.waitFor();
    await page.locator(".menu-toast-close").click();
    await toast.waitFor({ state: "detached" });
    await ctx.close();
  });

  test("an unfinished check moves, and stays on the device to be finished", async () => {
    const { ctx, page } = await open();
    await doCheck(page, 4);
    await go(page, "/login");
    assert.match(await page.locator("[data-login-saved]").innerText(), /Your check is safe: 4 of 10 answered\./);
    await go(page, (await linkFor(page, newEmail())).slice(BASE.length));
    await page.getByRole("link", { name: "Skip for now" }).click();
    await page.getByText("Your check is here.").waitFor();
    assert.ok(await page.evaluate((key) => localStorage.getItem(key), CHECK_KEY));
    await ctx.close();
  });

  test("the form's errors: format, too many tries, not sent, offline", async () => {
    const { ctx, page } = await open();
    await go(page, "/login");
    const input = page.getByLabel("Email");
    const button = page.getByRole("button", { name: SEND });
    assert.equal(await focused(page), "login-email", "ready to type on desktop");
    await input.fill("ahmed@gmial");
    assert.equal(await page.getByText("doesn’t look right").count(), 0, "not while typing");
    await button.click();
    assert.equal(await page.locator("#login-email-error").innerText(), "That email doesn’t look right.");
    assert.equal(await input.getAttribute("aria-invalid"), "true");
    assert.equal(await input.getAttribute("aria-describedby"), "login-email-error");
    assert.equal(await focused(page), "login-email");
    await input.fill("ahmed@gmail.com");
    assert.equal(await input.getAttribute("aria-invalid"), null, "clears as soon as it is valid");
    await page.locator("#login-email-error").waitFor({ state: "hidden" });

    for (const [status, error, words] of [
      [429, "rate_limited", "Too many tries. Wait a few minutes."],
      [502, "send_failed", "We couldn’t send the email. Try again in a minute."],
    ]) {
      await page.route("**/api/auth/email-link", (route) => route.fulfill({ status, json: { error } }));
      await button.click();
      await page.getByText(words).waitFor();
      assert.equal(await input.inputValue(), "ahmed@gmail.com");
      const [send, line] = [await button.boundingBox(), await page.locator("#login-send-error").boundingBox()];
      assert.ok(line.y >= send.y + send.height, "under the button");
      await page.unroute("**/api/auth/email-link");
    }

    let sends = 0;
    await page.route("**/api/auth/email-link", (route) => (sends++, route.abort()));
    await ctx.setOffline(true);
    await page.locator(".login-offline").waitFor();
    assert.equal(await button.getAttribute("aria-disabled"), "true");
    await button.click({ force: true });
    await page.waitForTimeout(200);
    assert.equal(sends, 0);
    assert.equal(await input.inputValue(), "ahmed@gmail.com");
    assert.match((await page.getByRole("status").allInnerTexts()).join(" "), /You're offline\. Connect to get your link\./);
    await ctx.setOffline(false);
    await page.locator(".login-offline").waitFor({ state: "hidden" });
    await ctx.close();
  });

  test("sending once, the countdown, sending again and a different email", async () => {
    const { ctx, page } = await open();
    await page.clock.install();
    await go(page, "/login");
    let sends = 0;
    let release;
    await page.route("**/api/auth/email-link", async (route) => {
      sends++;
      await new Promise((resolve) => (release = resolve));
      await route.fulfill({ status: 202, json: { sent: true } });
    });
    await page.getByLabel("Email").fill("ahmed@gmail.com");
    const button = page.locator(".login-send");
    const before = await button.boundingBox();
    await button.click();
    await page.getByRole("button", { name: "Sending…" }).waitFor();
    assert.deepEqual(await button.boundingBox(), before, "the button keeps its size");
    await button.click();
    assert.equal(sends, 1, "a second press does nothing");
    release();
    await page.clock.runFor(200);
    await page.getByRole("heading", { name: "Check your email." }).waitFor();
    assert.match(await page.locator(".login-sent .login-line").innerText(), /We sent a link to a\*\*\*@gmail\.com\. It works once, for 1 hour\./);
    const again = page.getByRole("button", { name: "Send again" });
    assert.equal(await again.getAttribute("aria-disabled"), "true");
    assert.match(await page.locator(".login-wait").innerText(), /available in (30|29) s/);
    await again.click({ force: true });
    assert.equal(sends, 1, "not before 30 seconds");
    const width = Math.round((await page.locator(".login-wait").boundingBox()).width);
    await page.clock.runFor(22_000);
    assert.match(await page.locator(".login-wait").innerText(), /available in\s+[78] s/);
    assert.equal(Math.round((await page.locator(".login-wait").boundingBox()).width), width, "the line doesn't move at one digit");
    await page.clock.runFor(9_000);
    assert.equal(await again.getAttribute("aria-disabled"), null);
    assert.match((await page.getByRole("status").allInnerTexts()).join(" "), /Send again is available\./);
    await again.click();
    await page.waitForFunction(() => document.querySelector(".login-again[aria-busy]"));
    release();
    await page.waitForFunction(() => document.querySelector(".login-again[aria-disabled]"));
    assert.equal(sends, 2);
    await page.getByRole("link", { name: "Use a different email" }).click();
    await page.clock.runFor(200);
    await page.getByRole("heading", { name: "Log in or start free." }).waitFor();
    assert.equal(await focused(page), "login-email");
    assert.equal(await page.evaluate(() => getSelection().toString()), "ahmed@gmail.com", "selected, ready to replace");
    await ctx.close();
  });

  test("new and known emails get the same answer", async () => {
    const { ctx, page } = await open();
    const known = newEmail("known");
    await go(page, (await linkFor(page, known)).slice(BASE.length));
    const answer = async (email) => {
      const response = await ctx.request.post(`${BASE}/api/auth/email-link`, { data: { email, intent: "log-in" } });
      const { devLink, ...body } = await response.json();
      assert.ok(devLink);
      return { status: response.status(), body };
    };
    assert.deepEqual(await answer(known), await answer(newEmail("new")));
    await ctx.close();
  });

  test("signed out: a signed-in page asks for the login and comes back; other addresses don't", async () => {
    const { ctx, page } = await open();
    const target = `/exams/${SLUG}/mocks`;
    await go(page, target);
    assert.equal(pathOf(page), `/login?next=${encodeURIComponent(target)}`);
    const next = new URL(page.url()).searchParams.get("next");
    await go(page, (await linkFor(page, newEmail(), next)).slice(BASE.length));
    assert.equal(pathOf(page), target);
    await go(page, `/login?next=${encodeURIComponent("/account")}`);
    assert.equal(pathOf(page), "/account", "already logged in");
    await go(page, "/login?next=//example.com");
    assert.equal(pathOf(page), "/home");
    await ctx.close();
  });

  test("the login opened in another tab: this one goes on by itself", async () => {
    const { ctx, page } = await open();
    await go(page, "/login?next=/account");
    const other = await ctx.newPage();
    await go(other, (await linkFor(page, newEmail())).slice(BASE.length));
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.waitForURL(`${BASE}/account`);
    await ctx.close();
  });

  test("without JavaScript: login, set-up, menu and log out all work", async () => {
    const { ctx, page } = await open({ javaScriptEnabled: false });
    await go(page, "/login?next=/account");
    await page.getByLabel("Email").fill("wrong");
    await page.locator(".login-send").click();
    await page.getByText("That email doesn’t look right.").waitFor();
    assert.equal(await page.getByLabel("Email").inputValue(), "wrong");
    const email = newEmail("nojs");
    await page.getByLabel("Email").fill(email);
    await page.locator(".login-send").click();
    await page.getByRole("heading", { name: "Check your email." }).waitFor();

    await go(page, (await linkFor(page, email)).slice(BASE.length));
    assert.equal(pathOf(page), "/start");
    await page.locator(".plan-submit").click();
    await page.getByText("Choose your exam.").waitFor();
    assert.ok(await page.locator("#plan-date-error").isVisible(), "every error at once");
    await page.locator(".start-card").first().click();
    await fillPlan(page);
    await page.locator(".plan-submit").click();
    await page.waitForURL(`${BASE}/home`);
    assert.equal(await page.locator(".hs-page h1").innerText(), PLAN_SAVED);
    await page.locator(".menu-links").getByRole("link", { name: "Plan" }).click();
    await page.waitForURL(`${BASE}/exams/${SLUG}/my-plan`);
    await page.locator(".menu-bar .menu-account-plain").click();
    await page.waitForURL(`${BASE}/account`);
    await page.getByRole("button", { name: "Log out", exact: true }).click();
    await page.waitForURL(`${BASE}/`);
    await go(page, "/home");
    assert.equal(pathOf(page), "/login?next=%2Fhome");
    await ctx.close();
  });
});

describe("first set-up", { concurrency: 4 }, () => {
  const openStart = async (options) => {
    const opened = await open(options);
    await go(opened.page, (await linkFor(opened.page, newEmail())).slice(BASE.length));
    assert.equal(pathOf(opened.page), "/start");
    return opened;
  };

  test("nothing chosen: every error at once, focus on the first question", async () => {
    const { ctx, page } = await openStart();
    assert.equal(await page.locator('input[name="exam"]:checked').count(), 0);
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.getByText("Choose your exam.").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.value), SLUG);
    assert.ok(await page.locator("#plan-date-error").isVisible());
    assert.equal(await page.locator(".plan-row .plan-error").count(), 7);
    await page.keyboard.press("ArrowDown");
    assert.ok(await page.getByRole("radio", { name: /Agentforce Sales Consultant/ }).isChecked(), "arrow keys choose");
    assert.equal(await page.getByText("Choose your exam.").count(), 0);
    await page.locator(".plan-reveal[data-open] .start-no-check").waitFor();
    await ctx.close();
  });

  test("changing the exam keeps the answers, and a reload too", async () => {
    const { ctx, page } = await openStart();
    const cards = page.locator(".start-card");
    const size = await cards.first().boundingBox();
    await cards.first().click();
    assert.deepEqual(await cards.first().boundingBox(), size, "choosing doesn't change its size");
    await fillPlan(page);
    await cards.nth(1).click();
    assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateFromToday(34));
    await page.reload({ waitUntil: "networkidle" });
    assert.ok(await page.getByRole("radio", { name: /Agentforce/ }).isChecked());
    assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateFromToday(34));
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.waitForURL(`${BASE}/home#plan`);
    assert.equal(await page.locator(".hs-page h1").innerText(), PLAN_SAVED);
    assert.match(await page.locator("#plan .hs-button").getAttribute("href"), /^\/exams\/agentforce-sales-consultant\/practice/);
    assert.equal(await page.locator(".menu-toast").count(), 0, "no check, no welcome message");
    await ctx.close();
  });

  test("answers given before the exam is chosen, or before a reload, stay when it changes", async () => {
    const { ctx, page } = await openStart();
    await fillPlan(page);
    await page.reload({ waitUntil: "networkidle" });
    for (const name of [/B2C Commerce Developer/, /Agentforce/]) {
      await page.locator(".start-card", { hasText: name }).click();
      assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateFromToday(34));
      await page.reload({ waitUntil: "networkidle" });
    }
    await ctx.close();
  });

  test("Back after making a plan: the button works again, and set-up offers only exams without a plan", async () => {
    const { ctx, page } = await openStart();
    await page.locator(".start-card").first().click();
    await fillPlan(page);
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.waitForURL(`${BASE}/home#plan`);
    await page.goBack();
    await page.waitForURL(`${BASE}/start?exam=${SLUG}`);
    assert.equal(await page.locator(".plan-submit:visible").getAttribute("aria-busy"), null);
    assert.match(await page.locator(".plan-submit:visible").innerText(), /Make my plan/);
    await go(page, `/start?exam=${OTHER}`);
    assert.deepEqual(await page.locator('input[name="exam"]').evaluateAll((radios) => radios.map((radio) => radio.value)), [OTHER]);
    await ctx.close();
  });

  test("a server error keeps the answers; an ended session leads to the login and back", async () => {
    const { ctx, page } = await openStart({ viewport: PHONE });
    await page.locator(".start-card").first().click();
    await fillPlan(page);
    await page.route("**/api/start", (route) => route.fulfill({ status: 500, json: {} }));
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.getByText("We couldn't build your plan. Try again.").waitFor();
    assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateFromToday(34));
    await page.unroute("**/api/start");
    await ctx.clearCookies();
    await page.getByRole("button", { name: "Make my plan" }).click();
    await page.waitForURL(`${BASE}/login?next=${encodeURIComponent(`/start?exam=${SLUG}`)}`);
    await go(page, (await linkFor(page, newEmail(), `/start?exam=${SLUG}`)).slice(BASE.length));
    assert.equal(await page.getByLabel("When is your exam?").inputValue(), dateFromToday(34), "the draft is still there");
    await ctx.close();
  });
});

describe("menu", { concurrency: 4 }, () => {
  test("each item opens its page and is marked; nothing in the bar moves", async () => {
    const { ctx, page, errors } = await open();
    await signInAsSample(page);
    const bar = page.locator(".menu-bar:visible"); // Next keeps the last pages hidden in the document
    const places = () => bar.locator(".menu-link").evaluateAll((links) => links.map((link) => Math.round(link.getBoundingClientRect().x * 10)));
    const start = await places();
    for (const [name, path] of [["Plan", "my-plan"], ["Guide", "guide"], [/^Practice ?, 6 reviews due$/, "practice"], ["Mocks", "mocks"]]) {
      await bar.getByRole("link", { name, exact: true }).click();
      await page.waitForURL(`${BASE}/exams/${SLUG}/${path}`);
      await bar.locator("[aria-current=page]", { hasText: name instanceof RegExp ? "Practice" : name }).waitFor();
      assert.equal(await bar.locator("[aria-current=page]").count(), 1);
      assert.equal(await bar.locator("[data-lit]").count(), 1);
      assert.deepEqual(await places(), start, String(name));
    }
    await page.goBack();
    await page.waitForURL(`${BASE}/exams/${SLUG}/practice`);
    assert.match(await bar.locator("[data-lit]").innerText(), /^Practice/, "Back lights the page, not the last press");
    await go(page, "/account");
    assert.equal(await bar.locator("[aria-current=page]").count(), 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  for (const [label, viewport] of [["desktop", DESKTOP], ["phone", PHONE]]) {
    test(`switching the exam on a page and on home (${label})`, async () => {
      const { ctx, page } = await open({ viewport });
      await go(page, (await linkFor(page, newEmail(), `/exams/${SLUG}/mocks`)).slice(BASE.length));
      const openMenu = async () => {
        if (viewport === PHONE) await page.getByRole("button", { name: /^Account menu, / }).click();
        else await page.getByRole("button", { name: /^Exam: / }).click();
        await page.getByRole("menu").waitFor();
      };
      await openMenu();
      assert.equal(await page.getByRole("menuitemradio", { name: "B2C Commerce Developer" }).getAttribute("aria-checked"), "true");
      await page.getByRole("menuitemradio", { name: "Agentforce Sales Consultant" }).click();
      await page.waitForURL(`${BASE}/exams/${OTHER}/mocks`);
      await go(page, "/home");
      await openMenu();
      assert.equal(await page.getByRole("menuitemradio", { name: "Agentforce Sales Consultant" }).getAttribute("aria-checked"), "true", "remembered");
      await page.getByRole("menuitemradio", { name: "B2C Commerce Developer" }).click();
      await page.waitForFunction((slug) => document.querySelector('.menu-link[href*="my-plan"]')?.getAttribute("href").includes(slug), SLUG);
      assert.equal(pathOf(page), "/home");
      assert.ok(await fits(page));
      await ctx.close();
    });
  }

  test("keyboard: skip link, account menu, Esc returns the focus", async () => {
    const { ctx, page } = await open();
    await signInAsSample(page);
    await page.keyboard.press("Tab");
    assert.equal(await focused(page), "Skip to content");
    await page.keyboard.press("Enter");
    assert.equal(await focused(page), "menu-content");
    const account = page.getByRole("button", { name: "Account menu, ahmed@gmail.com" });
    await account.focus();
    const ring = await account.evaluate((node) => getComputedStyle(node).outlineColor);
    assert.equal(ring, "rgb(255, 255, 255)", "a white ring on the sky bar");
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await menu.waitFor();
    assert.match(await menu.innerText(), /ahmed@gmail\.com/);
    await page.keyboard.press("l");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Log out", "a letter jumps to its row");
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "detached" });
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Account menu, ahmed@gmail.com");
    await ctx.close();
  });

  test("log out, then Back: nothing signed-in shows; a failure says so", async () => {
    const { ctx, page } = await open();
    await signInAsSample(page, "/account");
    const logOut = async () => {
      await page.getByRole("button", { name: "Account menu, ahmed@gmail.com" }).click();
      await page.getByRole("menuitem", { name: "Log out" }).click();
    };
    await page.route("**/api/auth/logout", (route) => route.fulfill({ status: 500 }));
    await logOut();
    await page.getByText("Couldn't log you out. Try again.").waitFor();
    await page.unroute("**/api/auth/logout");
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await page.waitForURL(`${BASE}/`);
    await page.goBack();
    await page.waitForURL(/\/login\?next=|\/dev\/sign-in|about:blank/).catch(() => {});
    assert.doesNotMatch(await page.locator("body").innerText(), /ahmed@gmail\.com/);
    const forged = await ctx.request.post(`${BASE}/api/auth/logout`, { headers: { Origin: "https://example.com" }, maxRedirects: 0 });
    assert.equal(forged.status(), 403);
    await ctx.close();
  });

  test("the guide: unchanged for guests, the menu without a jump for learners", async () => {
    const { ctx, page, errors } = await open();
    const paths = [`/exams/${SLUG}/guide`, `/exams/${SLUG}/guide/application-development`];
    let menuCode = 0;
    page.on("request", (request) => (request.url().endsWith("/api/me") ? menuCode++ : 0));
    for (const path of paths) {
      await go(page, path);
      assert.equal(await page.locator(".menu-slot").isVisible(), false);
    }
    assert.equal(menuCode, 0, "guests ask for nothing");
    await signInAsSample(page);
    for (const path of paths) {
      await go(page, path);
      await page.locator(".menu-bar [aria-current=page]").waitFor();
      assert.equal(await page.locator(".menu-bar [aria-current=page]").innerText(), "Guide");
      assert.ok((await page.evaluate(() => window.__cls)) < 0.02, `${path} jumped ${await page.evaluate(() => window.__cls)}`);
    }
    // The session ended, the hint is still there: the bar goes away and the guide stays.
    await ctx.clearCookies({ name: "rl_session" });
    await go(page, paths[0]);
    await page.locator(".menu-slot").waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});

/** What the visitor of a public page sees in its header. */
const headerLinks = (page) => page.locator(".nav nav a:visible").allInnerTexts();
const zoom = (page) => page.evaluate(() => getComputedStyle(document.documentElement).zoom);

describe("public pages and the guide, signed in", { concurrency: 4 }, () => {
  for (const [label, viewport, guest, learner] of [
    ["desktop", DESKTOP, ["Exams", "Method", "Pricing", "Log in", "Start free"], ["Exams", "Method", "Pricing", "Home"]],
    ["phone", PHONE, ["Start free"], ["Home"]],
  ]) {
    test(`the public header says Home to a learner, without a jump (${label})`, async () => {
      const { ctx, page, errors } = await open({ viewport });
      for (const path of ["/", `/exams/${SLUG}`]) {
        await go(page, path);
        assert.deepEqual(await headerLinks(page), guest, `guest ${path}`);
      }
      await signInAsSample(page);
      // Positions, not __cls: on a busy computer the landing page's late fonts add shifts that aren't the header's.
      const places = () => page.locator(".nav nav a:visible").evaluateAll(async (links) => {
        await document.fonts.ready;
        return links.map((link) => Math.round(link.getBoundingClientRect().x));
      });
      for (const path of ["/", `/exams/${SLUG}`]) {
        await go(page, path);
        assert.deepEqual(await headerLinks(page), learner, `learner ${path}`);
        assert.ok(await fits(page));
      }
      const settled = await places();
      if (viewport === PHONE) {
        await page.getByRole("button", { name: "Menu" }).click();
        assert.deepEqual(await page.locator("#nav-menu a:visible").allInnerTexts(), ["Exams", "Method", "Pricing"]);
        await page.keyboard.press("Escape");
      }
      // Right before React loads too: the page is the same one guests get.
      await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => route.abort());
      await page.reload({ waitUntil: "load" });
      assert.deepEqual(await headerLinks(page), learner);
      assert.deepEqual(await places(), settled, "nothing moves when React takes over");
      await page.unroute(/\/_next\/static\/chunks\/.*\.js/);
      await page.reload({ waitUntil: "networkidle" });
      await page.locator(".nav").getByRole("link", { name: "Home", exact: true }).click();
      await page.waitForURL(`${BASE}/home`);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  }

  const SECTION = `/exams/${SLUG}/guide/setup`;
  const PRACTICE = `/exams/${SLUG}/practice?section=setup`;

  test("the end of a guide section takes a learner straight to practice", async () => {
    const { ctx, page, errors } = await open();
    await signInAsSample(page, SECTION);
    await page.getByRole("link", { name: "Practise Setup" }).click();
    await page.waitForURL(BASE + PRACTICE);
    assert.ok(await page.getByRole("radio", { name: /^Setup/ }).isChecked());
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test("a guest gets the real sign-in link there, and it opens practice with the section chosen", async () => {
    const { ctx, page, errors } = await open();
    await go(page, SECTION);
    await page.getByRole("button", { name: "Practise Setup" }).click();
    await page.getByRole("button", { name: "Create a free account" }).click();
    const panel = page.locator(".gs-offer");
    const email = panel.getByLabel("Email");
    assert.ok(await email.evaluate((input) => input === document.activeElement));
    await email.fill("nope");
    await page.keyboard.press("Enter");
    await panel.getByText("That email doesn’t look right.").waitFor();
    assert.deepEqual(await scan(page), []);

    let sent;
    await page.route("**/api/auth/email-link", async (route) => {
      if (!sent) {
        sent = { body: route.request().postDataJSON() };
        return route.fulfill({ status: 502, json: { error: "send_failed" } });
      }
      const response = await route.fetch();
      const json = await response.json();
      sent = { ...sent, link: json.devLink };
      return route.fulfill({ response, json });
    });
    await email.fill(newEmail("guide"));
    await page.keyboard.press("Enter");
    await panel.getByText("We couldn’t send the email. Try again in a minute.").waitFor();
    assert.deepEqual([sent.body.intent, sent.body.next], ["log-in", PRACTICE]);
    await ctx.setOffline(true);
    await panel.locator(".login-offline").waitFor();
    await ctx.setOffline(false);
    await panel.getByRole("button", { name: SEND }).click();
    await panel.getByRole("heading", { name: "Check your email." }).waitFor();
    assert.equal(await focused(page), "Check your email.");
    assert.match(await panel.innerText(), /We sent a link to g\*\*\*@example\.com\. It works once, for 1 hour\./);
    assert.deepEqual(await scan(page), []);
    assert.equal(await page.locator("h1").count(), 1);

    const other = await ctx.newPage();
    await go(other, sent.link.slice(BASE.length));
    assert.equal(pathOf(other), PRACTICE);
    assert.ok(await other.getByRole("radio", { name: /^Setup/ }).isChecked());
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  test("the learner's text size and less movement reach the guide, later pages before the first paint", async () => {
    const { ctx, page, errors } = await open({ reducedMotion: "no-preference" });
    await go(page, (await linkFor(page, newEmail(), SECTION)).slice(BASE.length));
    assert.equal(await zoom(page), "1");
    for (const data of [{ textSize: "larger" }, { lessMovement: true }]) {
      const saved = await page.request.put(`${BASE}/api/account/settings`, { data: { exam: SLUG, ...data } });
      assert.equal(saved.status(), 200);
    }
    await page.reload(); // this device hasn't seen the choice: it comes with /api/me
    await page.waitForFunction(() => getComputedStyle(document.documentElement).zoom === "1.2");
    assert.equal(await page.locator(".gs-practise").evaluate((link) => getComputedStyle(link).transitionDuration), "1e-05s");

    // No answer from /api/me from here on. Not page.route(): it turns the cache off, and late fonts shift the page.
    await page.addInitScript(() => {
      const { fetch } = window;
      window.fetch = (url, ...rest) => (url === "/api/me" ? new Promise(() => {}) : fetch(url, ...rest));
    });
    for (const path of [SECTION, `/exams/${SLUG}/guide`]) {
      await page.goto(BASE + path, { waitUntil: "load" });
      assert.equal(await zoom(page), "1.2", `${path} on its own`);
      assert.ok((await page.evaluate(() => window.__cls)) < 0.02, `${path} jumped`);
      assert.ok(await fits(page), path);
    }
    await go(page, PRACTICE);
    await page.locator(".menu-bar:visible").getByRole("link", { name: "Guide", exact: true }).click();
    await page.locator(".guide-page:visible").waitFor();
    assert.equal(await zoom(page), "1.2", "from a page with the menu");
    // Logged out, the guide is everyone's again.
    await ctx.clearCookies();
    await page.goto(BASE + SECTION, { waitUntil: "load" });
    assert.equal(await zoom(page), "1");
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});

describe("every size", { concurrency: 4 }, () => {
  for (const viewport of [{ width: 320, height: 640 }, PHONE, { width: 720, height: 450 }, { width: 768, height: 1024 }, DESKTOP]) {
    test(`${viewport.width} px: nothing overflows, jumps or fails axe`, async () => {
      const { ctx, page, errors } = await open({ viewport });
      const checkPage = async (name) => {
        assert.ok(await fits(page), `${name} scrolls sideways`);
        assert.ok((await page.evaluate(() => window.__cls)) < 0.1, `${name} jumps`);
        assert.deepEqual(await scan(page), [], name);
      };
      await page.goto(`${BASE}/exams`);
      await page.evaluate(([key, value]) => localStorage.setItem(key, value), [CHECK_KEY, JSON.stringify(finishedSession())]);
      await go(page, "/login");
      assert.match(await page.locator("[data-login-saved]").innerText(), /6 of 10/);
      await checkPage("login");
      await go(page, (await linkFor(page, newEmail())).slice(BASE.length));
      await checkPage("set-up");
      await page.getByRole("button", { name: "Make my plan" }).click();
      await page.waitForTimeout(300); // the errors have faded in
      assert.deepEqual(await scan(page), [], "set-up with errors");
      await signInAsSample(page);
      await checkPage("home");
      if (viewport.width < 700) {
        const words = await page.locator(".menu-tab").evaluateAll((tabs) => tabs.map((tab) => tab.scrollWidth <= tab.clientWidth));
        assert.ok(words.every(Boolean), "the five words fit");
        const [tabs, content] = [await page.locator(".menu-tabs-bar").boundingBox(), await page.locator(".menu-space").boundingBox()];
        assert.ok(content.height >= tabs.height, "nothing hides under the tabs");
      }
      await page.getByRole("button", { name: /^Account menu, / }).click();
      await page.getByRole("menu").waitFor();
      assert.deepEqual(await scan(page), [], "account menu");
      const popup = await page.locator(".menu-popup").boundingBox();
      assert.ok(popup.x >= 0 && popup.x + popup.width <= viewport.width);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  }
});
