// End-to-end checks for the Account page (screen 23). Needs a running dev site, because the samples and the sign-in links
// exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/account.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "/exams/b2c-commerce-developer";
const PHONE = { viewport: { width: 375, height: 812 } };
const SAMPLES = ["free", "ended", "two-mocks", "late", "requested", "new-email", "no-date", "no-plan"];

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function logIn(context, email) {
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
}
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
/** The server sends the page before React listens to it. */
const ready = (page) =>
  until(
    () => page.locator(".account").evaluate((main) => [...main.querySelectorAll("button, input[type=radio]")].every((element) => Object.keys(element).some((key) => key.startsWith("__reactProps")))),
    "the page never got its scripts",
  );
async function go(page, query = "") {
  await page.goto(`${BASE}/account${query}`);
  await ready(page);
}
/** Each test has a sample learner of its own. */
async function open(query, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  const email = `paid-${randomUUID().slice(0, 13)}@example.com`;
  await logIn(context, email);
  const page = await context.newPage();
  await go(page, query);
  return { context, page, email };
}
const row = (page, name) => page.locator(".account-row").filter({ has: page.locator("dt", { hasText: new RegExp(`^${name}$`) }) });
const button = (page, name) => page.getByRole("button", { name, exact: true });
/** Like a press on the choice. The radio button covers its label. */
const choose = (page, name) => page.getByRole("radio", { name, exact: true }).check();
const dialog = (page) => page.getByRole("dialog");
const isFocused = (locator) => locator.evaluate((element) => element === document.activeElement);
const zoomOf = (page) => page.evaluate(() => Number(getComputedStyle(document.documentElement).zoom));
const saved = (page, name) => row(page, name).getByText("Saved", { exact: true });

describe("what the page says", { concurrency: 3 }, () => {
  it("a paid learner sees every row, with the numbers of the other screens", async () => {
    const { context, page, email } = await open();
    assert.deepEqual(await page.locator(".account h2").allInnerTexts(), ["My exam", "How it looks", "Access and receipts", "Login"]);
    for (const [name, value] of [
      ["Exam", "B2C Commerce Developer"],
      ["Exam date", "Sunday 24 January 2027"],
      ["Study days", "6 days a week"],
      ["Time zone", "Asia/Karachi"],
      ["Full access", "Ends 4 January 2028. It does not renew."],
      ["Receipt", "$25.20"],
      ["Refund", "You can ask for a refund until 18 January."],
      ["Email", email],
    ]) assert.ok((await row(page, name).innerText()).includes(value), `${name}: ${value}`);
    await row(page, "Receipt").getByRole("link").click();
    await page.waitForURL(`${BASE}/account/receipts/RL-2027-0001`);
    await context.close();
  });

  it("the free, ended and no-plan accounts", async () => {
    const { context, page } = await open("?sample=free");
    await page.getByText("Free account. No card on file.").waitFor();
    assert.match(await page.getByRole("link", { name: "See full access" }).getAttribute("href"), /^\/checkout\?exam=b2c/);
    assert.equal(await row(page, "Refund").count(), 0);
    await go(page, "?sample=ended");
    assert.match(await row(page, "Full access").innerText(), /Access ended on 4 January 2028\.\s+Your results stay here\./);
    await go(page, "?sample=no-plan");
    assert.equal(await page.getByRole("link", { name: "Set up my plan" }).getAttribute("href"), "/start?exam=b2c-commerce-developer");
    await go(page, "?sample=no-date");
    assert.match(await row(page, "Exam date").innerText(), /No date yet\s+Working towards/);
    await context.close();
  });

  it("the list on the left jumps to a card", async () => {
    const { context, page } = await open();
    const link = page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Login" });
    await link.click();
    assert.equal(await link.getAttribute("aria-current"), "true");
    await until(() => page.locator("#login").evaluate((card) => card.getBoundingClientRect().bottom <= innerHeight + 1), "the card is on the screen");
    await context.close();
  });
});

describe("choices that save at once", { concurrency: 3 }, () => {
  it("text size changes this page at once, then the others and the next visit", async () => {
    const { context, page } = await open();
    assert.equal(await zoomOf(page), 1);
    await choose(page, "Larger");
    assert.equal(await zoomOf(page), 1.2);
    await saved(page, "Text size").waitFor();
    await until(async () => (await saved(page, "Text size").count()) === 0, "it goes after 2 seconds", 4_000);
    await go(page);
    assert.ok(await page.getByRole("radio", { name: "Larger" }).isChecked());
    for (const path of ["/home", `${EXAM}/mocks`, `${EXAM}/mocks/sample`, "/checkout?exam=b2c-commerce-developer&sample=new"]) {
      await page.goto(`${BASE}${path}`);
      await until(async () => (await zoomOf(page)) === 1.2, path);
    }
    await page.goto(`${BASE}/`);
    assert.equal(await zoomOf(page), 1, "public pages keep their size");
    await context.close();
  });

  it("a menu opens under its button, and a dialog fits, with the largest text", async () => {
    for (const options of [PHONE, {}]) {
      const { context, page } = await open("", options);
      await choose(page, "Larger");
      await saved(page, "Text size").waitFor();
      await button(page, "Delete my account").click();
      const box = await dialog(page).boundingBox();
      const { width, height } = page.viewportSize();
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1, JSON.stringify(box));
      await button(page, "Keep my account").click();
      await page.evaluate(() => scrollTo(0, 0));
      const trigger = page.getByRole("button", { name: /^Account menu/ }).filter({ visible: true });
      if (await trigger.count()) {
        await trigger.click();
        await page.getByRole("menuitem", { name: "Log out" }).waitFor();
        await page.waitForTimeout(250);
        const [menu, from] = [await page.locator(".menu-popup-account").boundingBox(), await trigger.boundingBox()];
        assert.ok(Math.abs(menu.x + menu.width - (from.x + from.width)) < 2 && menu.y >= from.y + from.height - 2 && menu.y < from.y + from.height + 40, JSON.stringify([menu, from]));
      }
      await context.close();
    }
  });

  it("less movement stops animations", async () => {
    const { context, page } = await open();
    await choose(page, "Always on");
    await saved(page, "Less movement").waitFor();
    await button(page, "Delete my account").click();
    const times = await dialog(page).evaluate((element) => [getComputedStyle(element).transitionDuration, getComputedStyle(element).animationDuration]);
    assert.ok(times.join().split(",").every((time) => parseFloat(time) < 0.001), times.join());
    await context.close();
  });

  it("extra time reaches the next mock", async () => {
    const { context, page } = await open();
    await choose(page, "+25%");
    await saved(page, "Extra time in mocks").waitFor();
    await page.goto(`${BASE}${EXAM}/mocks`);
    await page.getByRole("button", { name: /^Start mock/ }).first().click();
    await page.getByRole("button", { name: "Start the clock" }).click();
    await page.waitForURL(/\/mocks\/(?!sample)[^/]+$/);
    await until(async () => /13[01]:\d\d/.test(await page.locator(".mock-exam-clock").innerText().then((text) => text.replace(/\s/g, ""))) || /13[01] minutes/.test(await page.locator(".mock-exam-clock").innerText()), "131 minutes, not 105");
    await context.close();
  });

  it("a save that fails brings the old value back, and Try again works", async () => {
    const { context, page } = await open("?sample=fails");
    // Not check(): the old value can be back before it looks.
    await page.getByRole("radio", { name: "Larger", exact: true }).click();
    await row(page, "Text size").getByText("Couldn't save.").waitFor();
    assert.ok(await page.getByRole("radio", { name: "Normal" }).isChecked());
    assert.equal(await zoomOf(page), 1);
    await row(page, "Text size").getByRole("button", { name: "Try again" }).click();
    await saved(page, "Text size").waitFor();
    assert.equal(await zoomOf(page), 1.2);
    await context.close();
  });

  it("fast changes end with the last one", async () => {
    const { context, page } = await open();
    for (const name of ["Larger", "Normal", "Large"]) await choose(page, name);
    await saved(page, "Text size").waitFor();
    await go(page);
    assert.ok(await page.getByRole("radio", { name: "Large", exact: true }).isChecked());
    await context.close();
  });
});

describe("the plan's dates", { concurrency: 3 }, () => {
  it("shows what a new date moves before saving, and Keep changes nothing", async () => {
    const { context, page } = await open();
    await button(page, "Change exam date").click();
    await dialog(page).locator('input[type="date"]').fill("2027-01-31");
    await dialog(page).getByText("Reviews only on Fri 29 and Sat 30 January.").waitFor();
    await dialog(page).getByText(/^Mock 2 moves from/).waitFor();
    await button(page, "Keep my plan").click();
    await dialog(page).waitFor({ state: "hidden" });
    assert.ok(await isFocused(button(page, "Change exam date")), "the focus goes back");
    assert.match(await row(page, "Exam date").innerText(), /24 January/);
    await button(page, "Change exam date").click();
    await dialog(page).locator('input[type="date"]').fill("2027-01-31");
    await button(page, "Save changes").click();
    await saved(page, "Exam date").waitFor();
    await until(async () => /Sunday 31 January 2027/.test(await row(page, "Exam date").innerText()), "the new date");
    await context.close();
  });

  it("a date in the past is refused in words", async () => {
    const { context, page } = await open();
    await button(page, "Change exam date").click();
    await dialog(page).locator('input[type="date"]').fill("2027-01-02");
    await button(page, "Save changes").click();
    assert.equal(await dialog(page).locator('input[type="date"]').getAttribute("aria-invalid"), "true");
    assert.ok(await dialog(page).isVisible());
    await context.close();
  });

  it("study days and the time zone", async () => {
    const { context, page } = await open();
    await button(page, "Change study days").click();
    await button(page, "Weekends off").click();
    await dialog(page).getByText(/no longer fit\. Full mocks need 105 minutes in one sitting\./).waitFor();
    await button(page, "Save changes").click();
    await until(async () => /4 days a week/.test(await row(page, "Study days").innerText()), "four days are left");
    await button(page, "Change time zone").click();
    await page.getByLabel("My time zone").selectOption("Europe/Berlin");
    await button(page, "Save").click();
    await saved(page, "Time zone").waitFor();
    await go(page);
    assert.match(await row(page, "Time zone").innerText(), /Europe\/Berlin/);
    await context.close();
  });
});

describe("refund", { concurrency: 3 }, () => {
  it("possible: both facts, an optional question, then Request sent", async () => {
    const { context, page } = await open();
    await button(page, "Request a refund").click();
    for (const text of ["Yes, a refund is possible.", "Bought 10 days ago. 1 mock started."]) await dialog(page).getByText(text).waitFor();
    await button(page, "Request refund").click();
    await dialog(page).getByText("Request sent. We reply within one working day.").waitFor();
    await button(page, "Close").last().click();
    await go(page);
    assert.match(await row(page, "Refund").innerText(), /Request sent\.\s+We reply within one working day\./);
    await context.close();
  });

  it("not possible: the reason on the page and in the dialog", async () => {
    const { context, page } = await open("?sample=two-mocks");
    const reason = "You started 2 mocks, so a refund isn't possible.";
    assert.ok((await row(page, "Refund").innerText()).includes(reason));
    await row(page, "Refund").getByRole("button").click();
    await dialog(page).getByText(reason).waitFor();
    assert.equal(await button(page, "Request refund").count(), 0);
    await context.close();
  });
});

describe("login", { concurrency: 3 }, () => {
  it("a new email starts working when its link is confirmed", async () => {
    const { context, page, email } = await open();
    await button(page, "Change email").click();
    for (const [wrong, words] of [["ahmed", "That email doesn't look right."], [email.toUpperCase(), "That's already your email."]]) {
      await page.getByLabel("New email").fill(wrong);
      await button(page, "Send the link").click();
      await dialog(page).getByText(words).waitFor();
    }
    const next = `new-${randomUUID().slice(0, 13)}@example.com`;
    await page.getByLabel("New email").fill(next);
    const [answer] = await Promise.all([page.waitForResponse("**/api/account/email"), button(page, "Send the link").click()]);
    const { devLink } = await answer.json();
    await dialog(page).getByText("Until you open it, you log in with your old address.").waitFor();
    await button(page, "Close").last().click();
    await row(page, "Email").getByText(`Open the link we sent to ${next}.`).waitFor();
    const other = await browser.newContext();
    await logIn(other, email);
    await page.goto(devLink);
    await page.getByRole("heading", { name: "Use this email?" }).waitFor();
    await page.getByText(`The account p***@example.com will log in with ${next} from now on.`).waitFor();
    assert.ok(!(await page.locator("main").innerText()).includes(email), "the old address is never shown in full");
    await button(page, "Use this email").click();
    await page.getByRole("heading", { name: "Your email is changed." }).waitFor();
    const elsewhere = await other.newPage();
    await elsewhere.goto(`${BASE}/account`);
    await elsewhere.waitForURL(/\/login/);
    await other.close();
    await page.getByRole("link", { name: "Log in", exact: true }).click();
    await page.waitForURL(/\/login\?next=%2Faccount/);
    await logIn(context, next);
    await go(page);
    await until(async () => (await row(page, "Email").innerText()).includes(next), "the new address");
    await page.goto(devLink);
    await page.getByRole("heading", { name: "This link no longer works." }).waitFor();
    await context.close();
  });

  it("log out on every device ends the login on another one, and cancels a waiting new email", async () => {
    const { context, page, email } = await open();
    const asked = await context.request.post(`${BASE}/api/account/email`, { data: { email: `not-mine-${randomUUID().slice(0, 13)}@example.com` } });
    const { devLink } = await asked.json();
    const other = await browser.newContext();
    await logIn(other, email);
    const elsewhere = await other.newPage();
    await elsewhere.goto(`${BASE}/account`);
    assert.equal(new URL(elsewhere.url()).pathname, "/account");
    await button(page, "Log out on every device").click();
    await page.waitForURL(`${BASE}/`);
    await elsewhere.reload();
    await elsewhere.waitForURL(/\/login/);
    await elsewhere.goto(devLink);
    await elsewhere.getByRole("heading", { name: "This link no longer works." }).waitFor();
    await Promise.all([context.close(), other.close()]);
  });
});

describe("delete my account", { concurrency: 3 }, () => {
  it("says what goes, starts on Keep, needs the email, then it is gone", async () => {
    const { context, page, email } = await open();
    await button(page, "Delete my account").click();
    await until(() => isFocused(button(page, "Keep my account")), "the focus starts on Keep");
    assert.deepEqual(await dialog(page).locator("li").allInnerTexts(), ["Your answers", "Your plan", "Your results", "Your saved questions"]);
    assert.equal(await dialog(page).getByRole("link", { name: "See privacy" }).getAttribute("href"), "/privacy");
    assert.equal(await dialog(page).getByRole("link", { name: "See the refund rule" }).getAttribute("href"), "/refunds");
    const confirm = dialog(page).getByRole("button", { name: "Delete my account" });
    await confirm.click();
    await dialog(page).getByText(`Type ${email} to confirm.`).waitFor();
    await button(page, "Keep my account").click();
    await dialog(page).waitFor({ state: "hidden" });
    await button(page, "Delete my account").click();
    await page.getByLabel("Type your email to confirm").fill(email);
    assert.ok((await context.cookies()).some(({ name }) => name === "rl_guest"));
    await confirm.click();
    await page.getByRole("heading", { name: "Your account is deleted." }).waitFor();
    assert.ok(!(await context.cookies()).some(({ name }) => name === "rl_guest"), "an unfinished check can't move into the next account");
    await button(page, "Go to the start page").click();
    await page.waitForURL(`${BASE}/`);
    await page.goto(`${BASE}/account`);
    await page.waitForURL(/\/login/);
    await context.close();
  });

  it("a refund request that is waiting is still answered", async () => {
    const { context, page } = await open("?sample=requested");
    await button(page, "Delete my account").click();
    await dialog(page).getByText("Your access ends. We still answer your refund request by email.").waitFor();
    assert.equal(await dialog(page).getByText("without a refund").count(), 0);
    await context.close();
  });

  it("offline, nothing is sent and the dialog says so", async () => {
    const { context, page, email } = await open();
    await button(page, "Delete my account").click();
    await page.getByLabel("Type your email to confirm").fill(email);
    await context.setOffline(true);
    await dialog(page).getByText("Connect to delete your account.").waitFor();
    const press = dialog(page).getByRole("button", { name: "Delete my account" });
    assert.equal(await press.getAttribute("aria-disabled"), "true");
    await press.click({ force: true });
    await context.setOffline(false);
    await go(page);
    assert.match(await row(page, "Email").innerText(), new RegExp(email));
    await context.close();
  });
});

describe("every size, keyboard and screen readers", { concurrency: 3 }, () => {
  it("nothing leaves the screen from 320 to 1440 px, at any text size", async () => {
    const { context, page } = await open();
    for (const size of ["Normal", "Larger"]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await choose(page, size);
      await until(async () => (await zoomOf(page)) === (size === "Larger" ? 1.2 : 1), size);
      for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const out = await page.evaluate(() => [...document.querySelectorAll(".account *")].filter((e) => e.checkVisibility() && !e.closest(".account-sr")).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className || e.tagName));
        assert.deepEqual(out, [], `${size} ${width}`);
      }
    }
    await context.close();
  });

  it("works with the keyboard only", async () => {
    const { context, page } = await open("", PHONE);
    await page.getByRole("radio", { name: "Normal" }).focus();
    await page.keyboard.press("ArrowRight");
    assert.ok(await page.getByRole("radio", { name: "Large", exact: true }).isChecked());
    await saved(page, "Text size").waitFor();
    await button(page, "Change exam date").focus();
    await page.keyboard.press("Enter");
    await dialog(page).waitFor();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press("Tab");
      await until(() => page.evaluate(() => document.activeElement.closest('[role="dialog"]') !== null), "Tab stays inside");
    }
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
    await until(() => isFocused(button(page, "Change exam date")), "the focus goes back");
    await context.close();
  });

  it("targets are at least 44 px tall on phones", async () => {
    const { context, page } = await open("", { ...PHONE, hasTouch: true });
    const small = await page.evaluate(() => [...document.querySelectorAll(".account button, .account .account-row a, .account-choice label")].filter((e) => e.checkVisibility()).filter((e) => Math.max(e.getBoundingClientRect().height, parseFloat(getComputedStyle(e, "::after").height) || 0) < 43.5).map((e) => `${e.innerText} ${e.getBoundingClientRect().height}`));
    assert.deepEqual(small, []);
    await context.close();
  });

  it("stays still with reduced motion", async () => {
    const { context, page } = await open("", { reducedMotion: "reduce" });
    await button(page, "Delete my account").click();
    await dialog(page).waitFor();
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await context.close();
  });

  it("axe finds nothing on the page or in the dialogs", async () => {
    const { context, page } = await open("", PHONE);
    const check = async (scope, name) => {
      await page.addScriptTag({ path: AXE });
      const problems = await page.evaluate(async (scope) => {
        const { violations } = await window.axe.run(scope);
        return violations.map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 140)}`);
      }, scope);
      assert.deepEqual(problems, [], name);
    };
    for (const sample of [null, ...SAMPLES]) {
      await go(page, sample ? `?sample=${sample}` : "");
      await check(".account", sample ?? "paid");
    }
    await go(page);
    for (const name of ["Change exam date", "Change study days", "Change time zone", "Request a refund", "Change email", "Delete my account"]) {
      await button(page, name).click();
      await dialog(page).waitFor();
      await page.waitForTimeout(250);
      await check('[role="dialog"]', name);
      await page.keyboard.press("Escape");
      await dialog(page).waitFor({ state: "hidden" });
    }
    await context.close();
  });
});
