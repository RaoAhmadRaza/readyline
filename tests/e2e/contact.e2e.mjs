// End-to-end checks for /contact. Needs a running site started with CONTACT_PROVIDER=console, and Playwright
// (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/contact.e2e.mjs
// CHROME=<path> uses an already downloaded Chromium instead of Playwright's own.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const URL = `${BASE}/contact`;
const GOOD = "Your explanation for #B2C-0217 links to an older page. Is the answer still right?";

let browser;
before(async () => (browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})));
after(() => browser.close());

/** Each context gets its own visitor address, so the server's per-address limit never spills between tests. */
const randomIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 250) + 1).join(".")}`;

async function open(path = URL, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { "x-forwarded-for": randomIp() }, ...options });
  context.setDefaultTimeout(15_000);
  const page = await context.newPage();
  await page.goto(path, { waitUntil: "load" });
  if (options.javaScriptEnabled !== false) await hydrated(page);
  const posts = [];
  page.on("request", (request) => request.method() === "POST" && posts.push(request.url()));
  return { context, page, posts };
}

/** React has attached to the form (its fiber keys are on hydrated nodes). */
const hydrated = (page) =>
  page.waitForFunction(() => Object.keys(document.querySelector(".contact-send") ?? {}).some((key) => key.startsWith("__react")));

const fields = (page) => ({
  topic: page.getByLabel("Topic"),
  email: page.getByLabel("Your email"),
  message: page.getByLabel("Message", { exact: true }),
  ref: page.getByLabel(/Reference code/),
  send: page.locator(".contact-send"),
});

const focusedLabel = (page) => page.evaluate(() => document.activeElement?.labels?.[0]?.textContent ?? document.activeElement?.textContent);

test("one h1, three equal quick-answer cards whose whole area is the link", async () => {
  const { context, page } = await open();
  assert.equal(await page.locator("h1").count(), 1);
  assert.equal(await page.locator("h1").textContent(), "Ask us anything.");
  assert.equal(await page.locator(".contact-sub").textContent(), "A person replies within one working day.");
  const cards = page.locator(".contact-card");
  assert.equal(await cards.count(), 3);
  const heights = await cards.evaluateAll((all) => all.map((card) => Math.round(card.getBoundingClientRect().height)));
  assert.equal(new Set(heights).size, 1, `card heights ${heights}`);
  assert.deepEqual(await page.locator(".contact-card-link").evaluateAll((links) => links.map((link) => link.getAttribute("href"))), [
    "/method#steps",
    "/refunds",
    "/method",
  ]);
  assert.match(await cards.nth(1).textContent(), /Full refund within 14 days if you started fewer than two mocks\./);
  // The middle of a card's text is covered by its link.
  const hit = await cards.nth(0).evaluate((card) => {
    const box = card.querySelector(".contact-card-text").getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest("a")?.getAttribute("href");
  });
  assert.equal(hit, "/method#steps");
  const mail = page.locator(".contact-email");
  assert.equal(await mail.getAttribute("href"), "mailto:support@readyline.example?subject=Readyline%20support");
  assert.match(await mail.textContent(), /\(opens your email app\)/);
  await context.close();
});

test("the reference code shows only for questions, keeps its value when hidden, and tidies itself on blur", async () => {
  const { context, page } = await open();
  const { topic, ref } = fields(page);
  assert.ok(await ref.isVisible());
  await ref.fill(" b2c 0217 ");
  await ref.blur();
  assert.equal(await ref.inputValue(), "#B2C-0217");
  await topic.selectOption("refund");
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".contact-ref")).visibility === "hidden");
  assert.equal(await ref.isVisible(), false);
  await topic.selectOption("question");
  assert.equal(await ref.inputValue(), "#B2C-0217");
  await context.close();
});

test("?topic and ?ref prefill only when the topic is real", async () => {
  const one = await open(`${URL}?topic=question&ref=b2c0142`);
  assert.equal(await fields(one.page).topic.inputValue(), "question");
  assert.equal(await fields(one.page).ref.inputValue(), "#B2C-0142");
  await one.context.close();
  const two = await open(`${URL}?topic=refund`);
  assert.equal(await fields(two.page).topic.inputValue(), "refund");
  await two.context.close();
  const three = await open(`${URL}?topic=chat`);
  assert.equal(await fields(three.page).topic.inputValue(), "question");
  await three.context.close();
});

test("Copy puts the address on the clipboard, says so, and goes back after 2 s", async () => {
  const { context, page } = await open();
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  const copy = page.locator(".contact-copy");
  await copy.click();
  await page.waitForFunction(() => document.querySelector(".contact-copy").textContent.trim() === "Copied");
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "support@readyline.example");
  assert.equal(await page.locator(".contact-email-row [role=status]").textContent(), "Email address copied");
  await page.waitForFunction(() => document.querySelector(".contact-copy").textContent.trim() === "Copy", null, { timeout: 3_000 });
  await context.close();
});

test("when the clipboard is blocked, the address is selected with a keyboard hint", async () => {
  const { context, page } = await open();
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"));
  });
  await page.locator(".contact-copy").click();
  assert.equal(await page.evaluate(() => getSelection().toString()), "support@readyline.example");
  assert.match(await page.locator(".contact-copy-hint").textContent(), /^Press (⌘C|Ctrl\+C) to copy$/);
  await context.close();
});

test("an empty send shows every error, focuses the first, and sends nothing", async () => {
  const { context, page, posts } = await open();
  const { email, message, send } = fields(page);
  await send.click();
  assert.equal(await focusedLabel(page), "Your email");
  assert.equal(await email.getAttribute("aria-invalid"), "true");
  assert.match(await page.locator(".contact-form").textContent(), /Enter an email we can reply to\./);
  assert.match(await page.locator(".contact-form").textContent(), /Tell us a little more \(20 characters or more\)\./);
  // The error is linked to its field.
  const described = await email.getAttribute("aria-describedby");
  assert.equal(await page.locator(`[id="${described}"]`).textContent(), "Enter an email we can reply to.");
  assert.equal(posts.length, 0);

  // After an error, each field re-checks as it is typed in.
  await email.fill("ahmed@gmial");
  assert.equal(await email.getAttribute("aria-invalid"), "true");
  await email.fill("ahmed@gmail.com");
  assert.equal(await email.getAttribute("aria-invalid"), null);
  await message.fill("Help pls");
  await send.click();
  assert.equal(await focusedLabel(page), "Message");
  await message.fill(GOOD);
  assert.equal(await page.locator(".contact-error").count(), 0);
  await context.close();
});

test("a malformed reference code blocks the send with its own message", async () => {
  const { context, page, posts } = await open();
  const { email, message, ref, send } = fields(page);
  await email.fill("ahmed@gmail.com");
  await message.fill(GOOD);
  await ref.fill("nope");
  await send.click();
  assert.match(await focusedLabel(page), /Reference code/);
  assert.match(await page.locator(".contact-form").textContent(), /Check the code\. It looks like #B2C-0142\./);
  assert.equal(posts.length, 0);
  await context.close();
});

test("characters are counted as code points, so an emoji counts once", async () => {
  const { context, page } = await open();
  await fields(page).message.fill("ok 👍");
  assert.equal((await page.locator(".contact-count").textContent()).trim(), "4 / 2000");
  await context.close();
});

test("over 2000: the count says so, the button refuses and points at the reason, nothing is sent", async () => {
  const { context, page, posts } = await open();
  const { email, message, send } = fields(page);
  const live = page.locator(".contact-form p[role=status]");
  await email.fill("ahmed@gmail.com");
  await message.fill("x".repeat(1_950));
  assert.equal(await live.textContent(), "50 characters left.");
  await message.fill("x".repeat(2_140));
  assert.equal((await page.locator(".contact-count").textContent()).trim(), "2140 / 2000");
  assert.equal(await page.locator(".contact-count").getAttribute("data-over"), "true");
  assert.equal(await send.getAttribute("aria-disabled"), "true");
  assert.equal(await message.getAttribute("aria-invalid"), "true");
  assert.match(await live.textContent(), /^Over 2000 characters/);
  await send.click({ force: true }); // aria-disabled stays focusable and pressable; Playwright needs telling
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Shorten your message to send it.");
  assert.equal(posts.length, 0);
  await message.fill("x".repeat(2_000));
  assert.equal(await live.textContent(), "Back under 2000 characters.");
  assert.equal(await send.getAttribute("aria-disabled"), null);
  await context.close();
});

/** A fresh address each time, so the server's per-address limit (5 an hour) never trips on reruns. Masks to a***@gmail.com. */
const freshEmail = () => `a${Date.now()}${Math.floor(Math.random() * 1e6)}@gmail.com`;

async function fillGood(page, email = freshEmail()) {
  const { email: box, message, topic } = fields(page);
  await topic.selectOption("account");
  await box.fill(email);
  await message.fill(GOOD);
}

test("a send shows Sent with the masked address, focused; Send another keeps topic and email", async () => {
  const { context, page, posts } = await open();
  const address = freshEmail();
  await fillGood(page, address);
  await fields(page).send.click();
  const heading = page.getByRole("heading", { name: "Sent." });
  await heading.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Sent.");
  assert.equal(await page.locator(".contact-sent-text").first().textContent(), "We'll reply to a***@gmail.com within one working day.");
  assert.equal(posts.length, 1, "one send, one request");
  await page.getByRole("button", { name: "Send another" }).click();
  const { topic, email, message } = fields(page);
  assert.equal(await topic.inputValue(), "account");
  assert.equal(await email.inputValue(), address);
  assert.equal(await message.inputValue(), "");
  assert.equal(await focusedLabel(page), "Topic");
  await page.reload({ waitUntil: "load" });
  await hydrated(page);
  assert.equal(await fields(page).email.inputValue(), "");
  await context.close();
});

test("a double click sends once and shows Sending…", async () => {
  const { context, page, posts } = await open();
  await fillGood(page);
  await page.route("**/contact", async (route) => {
    await new Promise((done) => setTimeout(done, 400));
    await route.continue();
  });
  await fields(page).send.dblclick();
  assert.equal((await fields(page).send.textContent()).trim(), "Sending…");
  assert.equal(await fields(page).send.getAttribute("aria-disabled"), "true");
  await page.getByRole("heading", { name: "Sent." }).waitFor();
  assert.equal(posts.length, 1);
  await context.close();
});

test("five sends an hour from this device, then the notice, without a request", async () => {
  const { context, page, posts } = await open();
  await page.evaluate(() => localStorage.setItem("rl:contact-sends", JSON.stringify([0, 1, 2, 3, 4].map((n) => Date.now() - n * 60_000))));
  await fillGood(page);
  await fields(page).send.click();
  await page.getByRole("alert").filter({ hasText: "You've sent several messages. We'll reply to those first." }).waitFor();
  assert.equal(posts.length, 0);
  await context.close();
});

test("the server's own limit (per address) also shows the notice", async () => {
  const { context, page } = await open();
  const email = `limit-${Date.now()}@gmail.com`;
  for (let n = 0; n < 5; n += 1) {
    await page.evaluate(() => localStorage.clear());
    await fillGood(page, email);
    await fields(page).send.click();
    await page.getByRole("heading", { name: "Sent." }).waitFor();
    await page.getByRole("button", { name: "Send another" }).click();
  }
  await page.evaluate(() => localStorage.clear());
  await fields(page).message.fill(GOOD);
  await fields(page).send.click();
  await page.getByRole("alert").filter({ hasText: "You've sent several messages." }).waitFor();
  await context.close();
});

test("a failed send keeps the message and offers the address", async () => {
  const { context, page } = await open();
  await fillGood(page);
  await page.route("**/contact", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await fields(page).send.click();
  const notice = page.getByRole("alert").filter({ hasText: "Couldn't send. Email us at support@readyline.example instead." });
  await notice.waitFor();
  assert.equal(await notice.locator("a").getAttribute("href"), "mailto:support@readyline.example?subject=Readyline%20support");
  assert.equal(await fields(page).message.inputValue(), GOOD);
  assert.equal((await fields(page).send.textContent()).trim(), "Send message");
  await context.close();
});

test("a filled honeypot looks sent", async () => {
  const { context, page } = await open();
  await fillGood(page);
  await page.evaluate(() => {
    document.querySelector('input[name="website"]').value = "http://spam.example";
  });
  await fields(page).send.click();
  await page.getByRole("heading", { name: "Sent." }).waitFor();
  await context.close();
});

test("without JavaScript: errors come back with the text kept, and a send lands on the sent state", async () => {
  const { context, page } = await open(URL, { javaScriptEnabled: false, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  assert.equal(await page.locator(".contact-copy").isVisible(), false, "no dead Copy button");
  const { email, message, send } = fields(page);
  await email.fill("ahmed@gmial");
  await message.fill(GOOD);
  await send.click();
  await page.waitForLoadState("load");
  assert.match(await page.locator(".contact-form").textContent(), /Enter an email we can reply to\./);
  assert.equal(await fields(page).message.inputValue(), GOOD);
  assert.equal(await fields(page).email.inputValue(), "ahmed@gmial");
  await fields(page).email.fill(freshEmail());
  await fields(page).send.click();
  await page.waitForURL(/\/contact#sent$/);
  assert.ok(await page.getByRole("heading", { name: "Sent." }).isVisible());
  assert.equal(await page.locator(".contact-form").isVisible(), false);
  assert.doesNotMatch(page.url(), /gmail/);
  await context.close();
});

test("reduced motion: no transitions or animations", async () => {
  const { context, page } = await open(URL, { reducedMotion: "reduce" });
  const styles = await page.evaluate(() =>
    [".contact-card", ".contact-form", ".contact-ref", ".contact-send"].map((selector) => {
      const style = getComputedStyle(document.querySelector(selector));
      return [style.transitionDuration, style.animationName];
    }),
  );
  for (const [duration, animation] of styles) {
    assert.match(duration, /^0s(, 0s)*$/);
    assert.equal(animation, "none");
  }
  await context.close();
});

test("phone and 200% zoom: one column, big controls, no sideways scroll", async () => {
  for (const viewport of [{ width: 375, height: 812 }, { width: 720, height: 450 }, { width: 320, height: 640 }]) {
    const { context, page } = await open(URL, { viewport });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no overflow at ${viewport.width}`);
    const xs = await page.locator(".contact-card").evaluateAll((all) => all.map((card) => Math.round(card.getBoundingClientRect().x)));
    assert.equal(new Set(xs).size, 1, "cards stack");
    assert.equal(await page.locator("h1").evaluate((h1) => getComputedStyle(h1).fontSize), "36px");
    const heights = await page.locator(".contact-input, .contact-send").evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    assert.ok(heights.every((height) => height >= 48), `controls ${heights}`);
    await context.close();
  }
});

test("no chat, no promises of speed, no CAPTCHA, no checkboxes", async () => {
  const { context, page } = await open();
  const text = await page.locator("body").innerText();
  assert.doesNotMatch(text, /chat|online|minutes|24\/7|captcha|newsletter/i);
  assert.equal(await page.locator('input[type="checkbox"]').count(), 0);
  await context.close();
});

test("SEO: title, description, canonical and ContactPage JSON-LD without a phone", async () => {
  const { context, page } = await open();
  assert.equal(await page.title(), "Contact | Readyline");
  assert.equal(await page.locator('meta[name="description"]').getAttribute("content"), "Ask us anything. A person replies within one working day.");
  assert.match(await page.locator('link[rel="canonical"]').getAttribute("href"), /\/contact$/);
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  assert.equal(data["@type"], "ContactPage");
  assert.deepEqual(data.mainEntity.contactPoint, { "@type": "ContactPoint", contactType: "customer support", email: "support@readyline.example" });
  assert.doesNotMatch(JSON.stringify(data), /telephone|hoursAvailable/);
  await context.close();
});

test("axe finds nothing, before and after errors", async () => {
  const { context, page } = await open();
  await page.addScriptTag({ path: AXE });
  const check = () => page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.length}`));
  assert.deepEqual(await check(), []);
  await fields(page).send.click();
  assert.deepEqual(await check(), []);
  await context.close();
});
