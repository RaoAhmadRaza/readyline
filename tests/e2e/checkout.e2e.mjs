// End-to-end checks for checkout, success and the receipt (screen 28). Needs a running dev site, because the samples, the
// sample payment and the sign-in links exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/checkout.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EXAM = "b2c-commerce-developer";
const SALES = "agentforce-sales-consultant";
const CHECKOUT = `${BASE}/checkout?exam=${EXAM}`;
const SAMPLE = `${CHECKOUT}&sample=new`;
const DONE = `${BASE}/checkout/done`;
const API = `${BASE}/api/checkout`;
const RECEIPT = `${BASE}/account/receipts/RL-2027-0001`;
const PHONE = { viewport: { width: 375, height: 812 } };

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function signedOut(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  return context;
}
const linkFor = async (context, email, next) => {
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email, intent: "log-in", ...(next && { next }) } });
  return (await sent.json()).devLink;
};
/** "paid" is the sample learner, "new" has bought nothing. */
async function newContext(options, kind = "new") {
  const context = await signedOut(options);
  await context.request.get(await linkFor(context, `${kind}-${randomUUID()}@example.com`), { maxRedirects: 0 });
  return context;
}
async function open(url, options, kind) {
  const context = await newContext(options, kind);
  const page = await context.newPage();
  await page.goto(url);
  await ready(page);
  return { context, page };
}

async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}
/** The server sends the page before React listens to it. */
const ready = (page) =>
  until(() => page.locator(".checkout-pay").evaluate((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))), "the page never got its scripts");
const pay = (page) => page.getByRole("button", { name: /^Pay|^Opening/ });
/** Playwright waits for a button that is off to be on. A learner doesn't. */
const pressGrey = (page) => pay(page).click({ force: true });
const box = (page) => page.getByRole("checkbox", { name: "Start my access now" });
const country = (page) => page.getByLabel("Country");
const heading = (page, name) => page.getByRole("heading", { level: 1, name });
const isFocused = (locator) => locator.evaluate((element) => element === document.activeElement);
const total = async (page) => (await page.locator(".checkout-total strong").innerText()).trim();
function watchOrders(page) {
  const sent = [];
  page.on("request", (request) => request.method() === "POST" && request.url() === API && sent.push(request.postDataJSON()));
  return sent;
}
const toPayment = async (page) => {
  await box(page).check();
  await pay(page).click();
  await heading(page, "Sample payment").waitFor();
};
const onScreen = (locator) =>
  locator.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    const bar = document.querySelector(".checkout-bar");
    const floor = getComputedStyle(bar).position === "fixed" ? bar.getBoundingClientRect().top : innerHeight;
    return top >= 56 && bottom <= floor;
  });

describe("the whole path", () => {
  it("the sample learner pays, waits, is in, and sees the receipt", async () => {
    const { context, page } = await open(SAMPLE, {}, "paid");
    assert.equal(await total(page), "$25.20");
    assert.equal(await country(page).inputValue(), "AE");
    await toPayment(page);
    assert.equal(await page.locator("input").count(), 0, "the sample payment asks for nothing");
    await page.getByRole("button", { name: "Pay", exact: true }).click();
    await heading(page, "Payment received. Opening your access…").waitFor();
    await heading(page, "You're in.").waitFor();
    await page.getByText("Full access to B2C Commerce Developer until 4 January 2028.").waitFor();
    assert.equal(await page.getByRole("link", { name: "See my updated plan" }).getAttribute("href"), `/exams/${EXAM}/my-plan`);
    await page.getByText("Receipt sent to p***@example.com").waitFor();
    await page.getByRole("link", { name: "View receipt" }).click();
    await heading(page, "Receipt").waitFor();
    assert.equal(page.url(), RECEIPT);
    const words = (await page.locator("article").innerText()).replace(/\s+/g, " ");
    for (const part of ["RL-2027-0001", "4 January 2027", "To be added", "United Arab Emirates", "$24.00", "VAT 5% $1.20", "Total paid $25.20", "How it was paid:", "Nothing renews."]) assert.ok(words.includes(part), part);
    await context.close();
  });

  it("a new learner chooses a country, pays, can start mock 1 and can't buy it twice", async () => {
    const { context, page } = await open(CHECKOUT);
    const mock = () => context.request.post(`${BASE}/api/mocks`, { data: { exam: EXAM, number: 1 } });
    assert.equal((await mock()).status(), 403);
    assert.deepEqual([await country(page).inputValue(), await pay(page).innerText()], ["", "Pay"]);
    await pay(page).click();
    await page.getByText("Choose your country, so we can work out the tax.").waitFor();
    assert.ok(await isFocused(country(page)));
    await country(page).selectOption("DE");
    await until(async () => (await total(page)) === "$28.56", "the German total never came");
    await toPayment(page);
    await page.getByRole("button", { name: "Pay", exact: true }).click();
    await heading(page, "You're in.").waitFor();
    assert.equal(await page.getByRole("link", { name: "Set up my plan" }).getAttribute("href"), `/start?exam=${EXAM}`);
    assert.equal((await mock()).status(), 201);
    await page.goto(CHECKOUT);
    await page.getByRole("heading", { name: /^You already have this until \d+ \w+ \d{4}\.$/ }).waitFor();
    assert.equal(await pay(page).count(), 0);
    await context.close();
  });

  it("a guest gives an email and the link comes back to the same order", async () => {
    const context = await signedOut();
    const page = await context.newPage();
    const sent = watchOrders(page);
    await page.goto(`${CHECKOUT}&country=GB`);
    await ready(page);
    assert.equal(await total(page), "$28.80");
    assert.equal(await box(page).count(), 0);
    await pressGrey(page);
    assert.ok(await isFocused(page.getByLabel("Email")), "Pay leads to the email");
    await page.getByLabel("Email").fill(`guest-${randomUUID()}@example.com`);
    const asked = [];
    await page.route(/email-link/, async (route) => {
      const response = await route.fetch();
      asked.push({ next: route.request().postDataJSON().next, link: (await response.json()).devLink });
      await route.fulfill({ response });
    });
    await page.getByRole("button", { name: "Send me a sign-in link" }).click();
    await page.getByRole("heading", { name: "Check your email." }).waitFor();
    assert.equal(asked[0].next, `/checkout?exam=${EXAM}&country=GB`);
    await page.goto(asked[0].link);
    await ready(page);
    assert.equal(new URL(page.url()).pathname, "/checkout");
    assert.deepEqual([await total(page), await box(page).isChecked(), sent.length], ["$28.80", false, 0]);
    await context.close();
  });
});

describe("paying", () => {
  it("without the tick nothing is sent, and the box gets the page and the focus", async () => {
    for (const options of [{}, PHONE]) {
      const { context, page } = await open(SAMPLE, options, "paid");
      const sent = watchOrders(page);
      await pay(page).click();
      const problem = page.getByText("Tick this box to continue.");
      await problem.waitFor();
      assert.ok(await isFocused(box(page)));
      assert.ok(await onScreen(problem), "the message can be seen");
      assert.equal(await box(page).getAttribute("aria-invalid"), "true");
      await page.keyboard.press("Space");
      assert.equal(await problem.count(), 0);
      assert.equal(sent.length, 0);
      await context.close();
    }
  });

  it("two presses make one order", async () => {
    const { context, page } = await open(SAMPLE, {}, "paid");
    const sent = watchOrders(page);
    await box(page).check();
    await pay(page).evaluate((button) => {
      button.click();
      button.click();
    });
    await heading(page, "Sample payment").waitFor();
    assert.equal(sent.length, 1);
    await context.close();
  });

  it("coming back without paying shows the order as it was", async () => {
    const { context, page } = await open(CHECKOUT);
    await country(page).selectOption("GB");
    await page.getByText("Buying for a company?").click();
    await page.getByLabel("Company name").fill("Acme");
    await toPayment(page);
    await page.getByRole("link", { name: "Go back without paying" }).click();
    await ready(page);
    assert.deepEqual([await country(page).inputValue(), await page.getByLabel("Company name").inputValue(), await box(page).isChecked()], ["GB", "Acme", true]);
    await pay(page).click();
    await heading(page, "Sample payment").waitFor();
    await page.goBack();
    await ready(page);
    await until(async () => /^Pay \$28\.80$/.test(await pay(page).innerText()), "Back leaves the button busy");
    await context.close();
  });

  it("a company without its name stops at the name", async () => {
    const { context, page } = await open(SAMPLE, {}, "paid");
    await page.getByText("Buying for a company?").click();
    await page.getByLabel("Tax number").fill("123");
    await page.getByText("Buying for a company?").click();
    await pay(page).click();
    await page.getByText("Add the company name, or clear the other boxes.").waitFor();
    await until(() => isFocused(page.getByLabel("Company name")), "the name never got the focus");
    await context.close();
  });

  it("a server error or a changed total keeps the learner here", async () => {
    const { context, page } = await open(SAMPLE, {}, "paid");
    await page.route(API, (route) => route.fulfill({ status: 500, body: "{}" }));
    await box(page).check();
    await pay(page).click();
    await page.getByText("We couldn't open the payment page. Nothing was charged. Try again.").waitFor();
    await page.unroute(API);
    const quote = { items: [{ slug: EXAM, name: "B2C Commerce Developer", cents: 2600 }], country: "AE", tax: { name: "VAT 5%", cents: 130 }, totalCents: 2730, currency: "USD" };
    await page.route(API, (route) => route.fulfill({ status: 409, json: { reason: "total", quote } }));
    await pay(page).click();
    await page.getByText("The total changed. Check it, then press Pay again.").waitFor();
    assert.deepEqual([await total(page), await pay(page).innerText()], ["$27.30", "Pay $27.30"]);
    await context.close();
  });

  it("the server refuses guests, wrong totals and other people's orders", async () => {
    const guest = await signedOut();
    const mine = await newContext();
    const other = await newContext();
    const data = { exams: [EXAM], country: "AE", company: null, totalCents: 2520, startNow: true };
    const post = async (context, rest) => (await context.request.post(API, { data: { ...data, ...rest } })).status();
    assert.equal(await post(guest), 401);
    for (const rest of [{ startNow: false }, { exams: [] }, { exams: [EXAM, EXAM] }, { exams: ["nope"] }, { country: "XX" }, { company: { name: "" } }, { company: { name: "x".repeat(121), address: "", taxNumber: "" } }]) assert.equal(await post(mine, rest), 400, JSON.stringify(rest).slice(0, 60));
    assert.equal(await post(mine, { totalCents: 1 }), 409);
    const order = (await (await mine.request.post(API, { data })).json()).url.split("/").at(-1);
    assert.equal((await mine.request.get(`${API}/${order}`)).status(), 200);
    assert.equal((await other.request.get(`${API}/${order}`)).status(), 404);
    assert.equal((await other.request.get(`${BASE}/checkout/sample-payment/${order}`)).status(), 404);
    assert.equal((await other.request.get(RECEIPT)).status(), 404);
    const confirm = (context, origin) => context.request.post(`${API}/${order}/sample`, { form: { outcome: "paid" }, headers: { origin } });
    assert.equal((await confirm(mine, "https://example.com")).status(), 404, "from another site");
    assert.equal((await confirm(other, BASE)).status(), 404, "by someone else");
    assert.equal((await (await mine.request.get(`${API}/${order}`)).json()).status, "open");
    await Promise.all([guest, mine, other].map((context) => context.close()));
  });
});

describe("states", () => {
  it("failed: nothing was charged, and Try again returns to the order", async () => {
    const { context, page } = await open(CHECKOUT);
    await country(page).selectOption("AE");
    await toPayment(page);
    await page.getByRole("button", { name: "The payment fails" }).click();
    await heading(page, "The payment didn't go through.").waitFor();
    await page.getByText("Nothing was charged.").waitFor();
    await page.getByRole("link", { name: "Try again" }).click();
    await ready(page);
    assert.deepEqual([await country(page).inputValue(), await box(page).isChecked()], ["AE", true]);
    await context.close();
  });

  it("waiting: after 30 seconds it says so, also after a refresh, and checkout leads back to it", async () => {
    const { context, page } = await open(CHECKOUT);
    await country(page).selectOption("AE");
    await toPayment(page);
    await page.getByRole("button", { name: /45 seconds/ }).click();
    await heading(page, "Payment received. Opening your access…").waitFor();
    const from = Date.now();
    await page.goto(CHECKOUT);
    await heading(page, "Payment received. Opening your access…").waitFor();
    await heading(page, "This is taking longer than usual.").waitFor({ timeout: 35_000 });
    assert.ok(Date.now() - from < 33_000, "a refresh doesn't start the 30 seconds again");
    await page.getByText("We'll email you. You won't be charged twice.").waitFor();
    await page.getByRole("link", { name: "Go to home" }).waitFor();
    await heading(page, "You're in.").waitFor();
    await context.close();
  });

  it("the tax can't be worked out: no Pay until Try again works", async () => {
    const { context, page } = await open(`${CHECKOUT}&sample=tax`, {}, "paid");
    const sent = watchOrders(page);
    assert.deepEqual([await pay(page).innerText(), await pay(page).getAttribute("aria-disabled")], ["Pay", "true"]);
    await box(page).check();
    await pressGrey(page);
    await page.getByRole("button", { name: "Try again" }).click();
    await until(async () => (await total(page)) === "$25.20", "the total never came");
    assert.equal(sent.length, 0);
    await context.close();
  });

  it("offline: Connect to pay, and nothing is sent later", async () => {
    const { context, page } = await open(SAMPLE, {}, "paid");
    const sent = watchOrders(page);
    await box(page).check();
    await context.setOffline(true);
    await page.getByText("Connect to pay.").waitFor();
    await pressGrey(page);
    await context.setOffline(false);
    await until(async () => (await pay(page).getAttribute("aria-disabled")) === null, "Pay never came back", 40_000);
    assert.equal(sent.length, 0);
    await context.close();
  });

  it("the cart: an exam that is owned already, one that isn't open, and an empty one", async () => {
    const context = await newContext({}, "paid");
    await context.addInitScript(([key, value]) => localStorage.getItem("set") ?? (localStorage.setItem(key, value), localStorage.setItem("set", "1")), ["readyline:cart", JSON.stringify([EXAM, SALES])]);
    const page = await context.newPage();
    await page.goto(`${BASE}/checkout`);
    await page.getByText("You already have this until 4 January 2028.").waitFor();
    assert.equal(await page.getByText("Agentforce").count(), 0, "an exam that isn't open leaves a saved cart");
    await page.evaluate(() => localStorage.setItem("readyline:cart", "[]"));
    await page.goto(`${BASE}/checkout`);
    await page.getByRole("heading", { name: "Your cart is empty." }).waitFor();
    await page.getByRole("link", { name: "Pick an exam guide" }).waitFor();
    await context.close();
  });

  it("an exam that isn't open can't be bought: not from a cart, not from an address, and the server refuses", async () => {
    const context = await newContext();
    await context.addInitScript(([key, value]) => localStorage.getItem("set") ?? (localStorage.setItem(key, value), localStorage.setItem("set", "1")), ["readyline:cart", JSON.stringify([EXAM, SALES])]);
    const page = await context.newPage();
    await page.goto(`${BASE}/checkout`);
    await ready(page);
    assert.equal(await page.locator(".checkout-items li").count(), 1);
    await country(page).selectOption("US");
    await toPayment(page);
    await page.getByRole("button", { name: "Pay", exact: true }).click();
    await heading(page, "You're in.").waitFor();
    await until(() => page.evaluate(() => localStorage.getItem("readyline:cart") === "[]"), "what was bought leaves the cart");

    await page.goto(`${BASE}/checkout?exam=${SALES}&country=US`);
    await page.getByRole("heading", { name: "Agentforce Sales Consultant: coming soon." }).waitFor();
    assert.equal(await pay(page).count(), 0);
    const order = { exams: [SALES], country: "US", company: null, totalCents: 2400, startNow: true };
    assert.equal((await context.request.post(API, { data: order })).status(), 400);
    assert.equal((await context.request.get(`${API}/quote?exam=${SALES}&country=US`)).status(), 404);
    await context.close();

    const other = await open(`${BASE}/checkout?exam=${EXAM}&exam=${SALES}&country=US`);
    await other.page.getByText("Agentforce Sales Consultant is coming soon, so it isn't in this order.").waitFor();
    assert.equal(await total(other.page), "$24.00");
    await other.context.close();
  });

  it("the success page and receipts of a guest lead to the login", async () => {
    const context = await signedOut();
    const page = await context.newPage();
    for (const url of [`${DONE}?order=${randomUUID()}`, RECEIPT]) {
      await page.goto(url);
      assert.equal(new URL(page.url()).searchParams.get("next"), url.replace(BASE, ""));
    }
    await context.close();
    const signedIn = await newContext();
    assert.equal((await signedIn.request.get(`${DONE}?order=${randomUUID()}`)).status(), 404);
    await signedIn.close();
  });
});

describe("for everyone", () => {
  it("the whole order works with the keyboard only", async () => {
    const { context, page } = await open(SAMPLE, {}, "paid");
    const press = async (locator) => {
      for (let i = 0; i < 30 && !(await isFocused(locator)); i++) await page.keyboard.press("Tab");
      assert.ok(await isFocused(locator));
    };
    await press(country(page));
    await press(page.locator("summary"));
    await page.keyboard.press("Enter");
    await press(page.getByLabel("Tax number"));
    await press(box(page));
    await page.keyboard.press("Space");
    await press(pay(page));
    await page.keyboard.press("Enter");
    await heading(page, "Sample payment").waitFor();
    await context.close();
  });

  it("fits every width, with nothing hidden behind the bar", async () => {
    const context = await newContext({}, "paid");
    const page = await context.newPage();
    for (const [width, height] of [[320, 640], [375, 812], [640, 400], [768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      for (const url of [SAMPLE, `${CHECKOUT}&sample=guest`, `${DONE}?sample=paid`, `${DONE}?sample=slow`, RECEIPT]) {
        await page.goto(url);
        // Open, so the company fields are measured as a learner sees them.
        await page.evaluate(() => document.querySelectorAll("main details").forEach((details) => (details.open = true)));
        const { over, small, short } = await page.evaluate(() => ({
          over: document.documentElement.scrollWidth - innerWidth,
          small: [...document.querySelectorAll("main *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.textContent),
          short: [...document.querySelectorAll("main :is(button, select, summary, input:not([type=hidden])), main a.checkout-button, main a.checkout-link")].filter((e) => e.getBoundingClientRect().height < 44 && !e.matches(".checkout-again")).map((e) => e.outerHTML.slice(0, 80)),
        }));
        assert.deepEqual([over <= 0, small, short], [true, [], []], `${width} ${url.replace(BASE, "")}`);
      }
    }
    await page.setViewportSize(PHONE.viewport);
    await page.goto(SAMPLE);
    await ready(page);
    for (const locator of [country(page), box(page), page.getByRole("link", { name: /Refund details/ })]) {
      await locator.focus();
      assert.ok(await onScreen(locator), "behind the bar");
    }
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    assert.ok(await onScreen(page.locator(".checkout-small")), "the last line can be read");
    await context.close();
  });

  it("passes axe in every state, with one h1 each", async () => {
    const context = await newContext({}, "paid");
    const page = await context.newPage();
    for (const url of [SAMPLE, `${CHECKOUT}&sample=tax`, `${CHECKOUT}&sample=guest`, CHECKOUT, `${DONE}?sample=paid`, `${DONE}?sample=waiting`, `${DONE}?sample=slow`, `${DONE}?sample=failed`, RECEIPT]) {
      await page.goto(url);
      if (url === SAMPLE) {
        await ready(page);
        await page.locator("summary").click();
        await pay(page).click();
        await page.getByText("Tick this box to continue.").waitFor();
      }
      await page.addScriptTag({ path: AXE });
      const { violations } = await page.evaluate(() => window.axe.run({ exclude: ["nextjs-portal"] }));
      assert.deepEqual(violations.map(({ id, nodes }) => [id, nodes[0].html.slice(0, 120)]), [], url);
      assert.equal(await page.locator("h1").count(), 1, url);
    }
    await context.close();
  });

  it("the receipt prints on one page, and reduced motion stops the ring", async () => {
    const context = await newContext({ reducedMotion: "reduce" }, "paid");
    const tab = await context.newPage();
    await tab.goto(`${DONE}?sample=waiting`);
    assert.equal(await tab.locator(".checkout-ring").evaluate((ring) => getComputedStyle(ring).animationName), "none");
    await tab.goto(RECEIPT);
    const pdf = (await tab.pdf({ preferCSSPageSize: true })).toString("latin1");
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length, 1);
    await tab.emulateMedia({ media: "print" });
    assert.deepEqual([await tab.locator(".app-bar").isVisible(), await tab.locator(".checkout-print").isVisible()], [false, false]);
    await context.close();
  });
});
