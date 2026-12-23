// End-to-end checks for the report dialog. Needs a running PRODUCTION site that may store reports, and Playwright
// (not installed by the project):
//   REPORT_STORE=memory npx next start -p 3115
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3115 node --test tests/e2e/report.e2e.mjs
// SHOTS=<folder> also saves screenshots.
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3115";
const { SHOTS } = process.env;
const Q1 = "exams/b2c-commerce-developer";
const CHECK = `${Q1}/check`;
const WIDE = { width: 2100, height: 1000 };
const PHONE = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true };
const HOUR = 3_600_000;

let browser;
before(async () => (browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {})));
after(() => browser.close());

/** Each visitor has its own address, so the server's hourly limit never joins two tests. */
async function open(path, { storage = {}, ...options } = {}) {
  const ip = [10, randomInt(255), randomInt(255), randomInt(255)].join(".");
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, extraHTTPHeaders: { "x-forwarded-for": ip }, ...options });
  context.setDefaultTimeout(10_000);
  await context.addInitScript((entries) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value));
  }, storage);
  const page = await context.newPage();
  page.sent = [];
  page.answers = [];
  page.on("request", (r) => r.url().endsWith("/api/reports") && page.sent.push(r.postDataJSON()));
  page.on("response", (r) => r.url().endsWith("/api/reports") && page.answers.push(r.status()));
  await page.goto(`${BASE}/${path}`, { waitUntil: "load" });
  return page;
}
const dialog = (page) => page.getByRole("dialog", { name: /Report a problem|Thanks/ });
const reportButton = (page) => page.getByRole("button", { name: "Report this question" }).first();
async function openReport(path, options) {
  const page = await open(path, options);
  await reportButton(page).click();
  await dialog(page).waitFor();
  await page.waitForTimeout(250); // opening motion
  return page;
}
const pick = (page, label) => dialog(page).getByRole("radio", { name: label }).check();
const send = (page) => dialog(page).getByRole("button", { name: "Send report" }).click();
const focused = (page) => page.evaluate(() => document.activeElement?.textContent || document.activeElement?.value || document.activeElement?.tagName);
const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
const box = (locator) => locator.boundingBox();
const close = (page) => page.context().close();

describe("report dialog", { concurrency: 4 }, () => {
  test("wide screens: beside the card, level with it, with the question uncovered", async () => {
    const page = await openReport(CHECK, { viewport: WIDE });
    const [card, popup, bar] = [await box(page.locator(".qc-card")), await box(dialog(page)), await box(page.locator(".check-bar"))];
    assert.equal(Math.round(popup.width), 560);
    assert.equal(Math.round(popup.x - (card.x + card.width)), 32);
    assert.ok(Math.abs(popup.y - card.y) <= 1, `dialog ${popup.y}, card ${card.y}`);
    assert.ok(card.y >= bar.height, "the card is below the sticky bar");
    await shot(page, "beside");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.waitForFunction(() => document.querySelector(".report-popup").dataset.side === "center");
    await close(page);
  });

  for (const width of [1440, 1024, 768]) {
    test(`${width} px without room: centred, 560 px, inside the screen`, async () => {
      const page = await openReport(Q1, { viewport: { width, height: 800 } });
      const popup = await box(dialog(page));
      assert.equal(Math.round(popup.width), 560);
      assert.ok(Math.abs(popup.x + popup.width / 2 - width / 2) <= 1);
      assert.ok(popup.height <= 752.5, `${popup.height}`);
      assert.ok(await dialog(page).getByRole("button", { name: "Send report" }).isVisible());
      if (width === 1440) await shot(page, "centred");
      await close(page);
    });
  }

  test("opens on the first radio; closing returns to Report; a chosen reason alone asks nothing", async () => {
    const page = await openReport(Q1);
    assert.equal(await page.evaluate(() => document.activeElement.value), "answer_wrong");
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement.value), "explanation");
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "detached" });
    assert.equal(await page.evaluate(() => document.activeElement.className), "qc-report");
    await close(page);
  });

  test("keys typed in the dialog never answer the question behind it", async () => {
    const page = await openReport(Q1);
    await page.keyboard.press("2");
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).pressSequentially("1x2");
    assert.equal(await page.locator('.qc-card [aria-checked="true"]').count(), 0);
    await close(page);
  });

  test("validation: every message, with an icon, aria-invalid and focus", async () => {
    const page = await openReport(Q1);
    const popup = dialog(page);
    const expectError = async (message, field) => {
      const error = popup.locator(".contact-error", { hasText: message });
      await error.waitFor();
      assert.equal(await error.locator("svg").count(), 1);
      assert.equal(await field.getAttribute("aria-invalid"), "true");
      const described = (await field.getAttribute("aria-describedby")).split(" ");
      assert.ok(described.includes(await error.getAttribute("id")));
    };
    const text = popup.getByRole("textbox", { name: /Tell us more/ });
    const email = popup.getByRole("textbox", { name: /Email for our reply/ });
    await send(page);
    await expectError("Choose what's wrong.", popup.getByRole("radiogroup"));
    assert.equal(await page.evaluate(() => document.activeElement.value), "answer_wrong");
    await shot(page, "no-reason");

    await pick(page, "Something else");
    assert.equal(await popup.getByText("Choose what's wrong.").count(), 0, "clears as soon as it's fixed");
    assert.equal(await popup.locator("label", { hasText: "Tell us more" }).textContent(), "Tell us more ");
    await expectError("Tell us what's wrong.", text);
    await text.fill("The path is wrong");
    assert.equal(await popup.getByText("Tell us what's wrong.").count(), 0);

    await email.fill("ahmed@gmial");
    await expectError("Enter an email we can reply to, or leave it empty.", email);
    await send(page);
    assert.equal(await page.evaluate(() => document.activeElement.type), "email");
    await email.fill("");

    await text.fill("a".repeat(1001));
    await expectError("Shorten your report to send it.", text);
    assert.equal(await popup.locator(".contact-count").textContent(), "1001 / 1000");
    const button = popup.getByRole("button", { name: "Send report" });
    assert.equal(await button.getAttribute("aria-disabled"), "true");
    await button.click({ force: true });
    assert.match(await focused(page), /Shorten your report/);
    assert.equal(page.sent.length, 0);
    await close(page);
  });

  test("closing with text asks first: Keep writing has focus, Esc keeps, Discard clears", async () => {
    const page = await openReport(Q1);
    const popup = dialog(page);
    await popup.getByRole("textbox", { name: /Tell us more/ }).fill("Half a thought");
    await page.mouse.click(5, 5);
    await popup.getByText("Discard your report?").waitFor();
    assert.equal(await focused(page), "Keep writing");
    await shot(page, "discard");
    await page.keyboard.press("Escape");
    assert.equal(await popup.getByText("Discard your report?").count(), 0);
    assert.equal(await popup.getByRole("textbox", { name: /Tell us more/ }).inputValue(), "Half a thought");
    await popup.getByRole("button", { name: "Cancel" }).click();
    await popup.getByRole("button", { name: "Discard" }).click();
    await popup.waitFor({ state: "detached" });
    await reportButton(page).click();
    assert.equal(await popup.getByRole("textbox", { name: /Tell us more/ }).inputValue(), "");
    await close(page);
  });

  test("sent with an email: exact payload, masked address, then Reported with focus, for 24 hours", async () => {
    const page = await open(Q1);
    await page.locator('[data-option-id="o3"]').click();
    const shown = await page.locator("[data-option-id]").evaluateAll((rows) => rows.map((row) => row.dataset.optionId));
    await reportButton(page).click();
    await pick(page, "An explanation is wrong or unclear");
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).fill("Option C's reason is wrong.");
    await dialog(page).getByRole("textbox", { name: /Email/ }).fill("ahmed@gmail.com");
    await shot(page, "filled");
    await send(page);
    await page.getByRole("heading", { name: "Thanks." }).waitFor();
    assert.equal(await focused(page), "Thanks.");
    await dialog(page).getByText("We'll reply to a***@gmail.com.").waitFor();
    assert.equal(await dialog(page).getByRole("link", { name: "Corrections page" }).getAttribute("href"), "/corrections");
    const [{ reportId, sentAt, ...rest }] = page.sent;
    assert.match(reportId, /^[0-9a-f-]{36}$/);
    assert.ok(Math.abs(Date.now() - Date.parse(sentAt)) < 60_000);
    assert.deepEqual(rest, {
      kind: "question", ref: "#B2C-0142", version: "1", optionOrder: shown, chosenOptionId: "o3", context: "q1",
      reason: "explanation", text: "Option C's reason is wrong.", email: "ahmed@gmail.com", pageUrl: `/${Q1}`,
    });
    assert.equal(await page.locator(".qc-report").count(), 1, "the card changes only after the dialog closes");
    await page.waitForTimeout(300);
    await shot(page, "sent");
    await dialog(page).getByRole("button", { name: "Done" }).click();
    const status = page.locator('.qc-reported[role="status"]');
    await status.waitFor();
    assert.equal(await status.textContent(), "Reported");
    assert.equal(await page.evaluate(() => document.activeElement.className), "qc-reported");
    await shot(page, "reported");
    await page.reload();
    await status.waitFor();
    // The same code in the check is the same question.
    await page.evaluate((day) => localStorage.setItem("rl:reported", JSON.stringify({ "#B2C-0142": Date.now() - day })), 24 * HOUR);
    await page.reload();
    await reportButton(page).waitFor();
    await close(page);
  });

  test("sent without an email promises no reply; signed in replies to the account and sends no email", async () => {
    const guest = await openReport(Q1);
    await pick(guest, "Typo or broken link");
    await send(guest);
    await guest.getByRole("heading", { name: "Thanks." }).waitFor();
    assert.equal(await dialog(guest).getByText("We'll reply").count(), 0);
    await close(guest);

    const member = await openReport(Q1, { storage: { "rl:mock-session": { signedIn: true, access: {} } } });
    await dialog(member).getByText("We'll reply to your account email.").waitFor();
    assert.equal(await dialog(member).getByRole("textbox", { name: /Email/ }).count(), 0);
    await pick(member, "Typo or broken link");
    await send(member);
    await member.getByRole("heading", { name: "Thanks." }).waitFor();
    await dialog(member).getByText("We'll reply to your account email.").waitFor();
    assert.equal("email" in member.sent[0], false);
    await close(member);
  });

  test("the server's own 24-hour check answers 409 and shows the same notice", async () => {
    const page = await open(Q1); // no check started: the first report sets the anonymous cookie
    await page.locator(".qc-card").waitFor();
    const report = async () => {
      await reportButton(page).click();
      await pick(page, "It's out of date");
      await send(page);
    };
    await report();
    await dialog(page).getByRole("button", { name: "Done" }).click();
    await page.locator(".qc-reported").waitFor();
    await page.evaluate(() => localStorage.removeItem("rl:reported"));
    await page.reload();
    await page.locator(".qc-card").waitFor();
    await report();
    await dialog(page).getByText("You've reported this one already. We're on it.").waitFor();
    assert.equal(await focused(page), "Done");
    await shot(page, "already");
    assert.deepEqual(page.answers, [201, 409]);
    await close(page);
  });

  test("the endpoint refuses oversized bodies, other content types, and walking through codes", async () => {
    const headers = { "x-forwarded-for": "10.9.9.9", "content-type": "application/json" };
    const post = (body, more = {}) => fetch(`${BASE}/api/reports`, { method: "POST", headers: { ...headers, ...more }, body, duplex: "half" });
    const chunked = new ReadableStream({
      start(controller) {
        for (let i = 0; i < 20; i++) controller.enqueue(new TextEncoder().encode("a".repeat(1000)));
        controller.close();
      },
    });
    assert.equal((await post(chunked)).status, 413);
    assert.equal((await post("{}", { "content-type": "text/plain" })).status, 415);
    const probes = await Promise.all(Array.from({ length: 125 }, () => post("{}").then((r) => r.status)));
    assert.ok(probes.includes(429), "attempts run out");
  });

  test("offline: kept, marked Reported, and stored once after reconnecting", async () => {
    const page = await openReport(Q1);
    await page.context().setOffline(true);
    await pick(page, "It's out of date");
    await send(page);
    await dialog(page).getByText("Couldn't send. Your report is kept; we'll send it when you're back online.").waitFor();
    assert.equal(await focused(page), "Done");
    await page.waitForTimeout(250);
    await shot(page, "queued");
    await dialog(page).getByRole("button", { name: "Done" }).click();
    await page.locator(".qc-reported").waitFor();
    const queue = () => page.evaluate(() => JSON.parse(localStorage.getItem("rl:report-queue")));
    const [{ payload }] = await queue();
    await page.context().setOffline(false);
    await page.waitForFunction(() => localStorage.getItem("rl:report-queue") === "[]");
    assert.deepEqual(page.answers, [201]);
    // The same report again is recognised, not stored twice.
    const again = await page.request.post(`${BASE}/api/reports`, { data: payload });
    assert.equal(again.status(), 200);
    await close(page);
  });

  test("a server error queues too, and the next page load sends it", async () => {
    const page = await open(Q1);
    await page.route("**/api/reports", (route) => route.fulfill({ status: 503, json: { success: false } }));
    await reportButton(page).click();
    await pick(page, "It's out of date");
    await send(page);
    await dialog(page).getByText("Couldn't send.").waitFor();
    await page.unroute("**/api/reports");
    await page.reload();
    await page.waitForFunction(() => localStorage.getItem("rl:report-queue") === "[]");
    assert.equal(page.answers.at(-1), 201);
    await close(page);
  });

  test("a report the server will never take: the text stays and nothing is marked or queued", async () => {
    const page = await openReport(Q1);
    await page.route("**/api/reports", (route) => route.fulfill({ status: 400, json: { success: false } }));
    await pick(page, "Something else");
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).fill("Keep me");
    await send(page);
    await dialog(page).getByText("This page has changed since you opened it.").waitFor();
    assert.equal(await dialog(page).getByRole("textbox", { name: /Tell us more/ }).inputValue(), "Keep me");
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem("rl:report-queue"), localStorage.getItem("rl:reported")]), ["[]", null]);
    await close(page);
  });

  test("leaving from Thanks by the Corrections link, then going back: the card says Reported", async () => {
    const page = await openReport(Q1);
    await pick(page, "It's out of date");
    await send(page);
    await dialog(page).getByRole("link", { name: "Corrections page" }).click();
    await page.waitForURL("**/corrections");
    await page.goBack();
    await page.locator(".qc-reported").waitFor();
    assert.equal(await dialog(page).count(), 0);
    await close(page);
  });

  test("Enter behind the discard question doesn't send", async () => {
    const page = await openReport(Q1);
    await pick(page, "It's out of date");
    const email = dialog(page).getByRole("textbox", { name: /Email/ });
    await email.fill("ahmed@gmail.com");
    await page.keyboard.press("Escape");
    await dialog(page).getByText("Discard your report?").waitFor();
    await email.press("Enter");
    await page.waitForTimeout(200);
    assert.equal(page.sent.length, 0);
    await close(page);
  });

  test("the 11th report in an hour: says so, keeps the text, sends nothing", async () => {
    const now = Date.now();
    const page = await openReport(Q1, { storage: { "rl:report-sends": Array.from({ length: 10 }, (_, i) => now - i * 1000) } });
    await pick(page, "Something else");
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).fill("One more thing");
    await send(page);
    await dialog(page).getByText("You've sent several reports. We'll check those first.").waitFor();
    assert.equal(await dialog(page).getByRole("button", { name: "Send report" }).getAttribute("aria-disabled"), "true");
    assert.equal(await dialog(page).getByRole("textbox", { name: /Tell us more/ }).inputValue(), "One more thing");
    assert.equal(page.sent.length, 0);
    await shot(page, "limited");
    await close(page);
  });

  test("a double press sends one report", async () => {
    const page = await openReport(Q1);
    await page.route("**/api/reports", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    await pick(page, "It's out of date");
    await dialog(page).getByRole("button", { name: "Send report" }).dblclick();
    await dialog(page).getByRole("button", { name: "Sending…" }).waitFor();
    await page.getByRole("heading", { name: "Thanks." }).waitFor();
    assert.equal(page.sent.length, 1);
    await close(page);
  });

  test("guide: the topic in the title, its own reasons, and a guide payload", async () => {
    const page = await open(`${Q1}/guide/application-development`);
    await page.getByRole("button", { name: "Found a mistake? Report it" }).click();
    await dialog(page).waitFor();
    const title = await dialog(page).locator(".report-title").textContent();
    assert.match(title, /^Report a problem with .+/);
    assert.equal(await dialog(page).locator(".report-stem").textContent(), "Application development");
    assert.equal(await dialog(page).getByRole("radio").count(), 5);
    assert.equal(await dialog(page).getByRole("radio", { name: "The marked answer is wrong" }).count(), 0);
    await pick(page, "This section is confusing");
    await shot(page, "guide");
    await send(page);
    await page.getByRole("heading", { name: "Thanks." }).waitFor();
    const [{ kind, ref, sectionSlug, reason }] = page.sent;
    assert.deepEqual({ kind, ref, sectionSlug, reason }, { kind: "guide", ref: null, sectionSlug: "application-development", reason: "confusing" });
    await dialog(page).getByRole("button", { name: "Done" }).click();
    await dialog(page).waitFor({ state: "detached" });
    assert.match(await focused(page), /Report it/);
    await close(page);
  });

  test("contact: a typed code is normalised, loads its question, and an unknown one is caught", async () => {
    const page = await open("contact");
    await page.getByRole("button", { name: "Report a question" }).click();
    await dialog(page).waitFor();
    const code = dialog(page).getByRole("textbox", { name: "Reference code" });
    assert.equal(await code.evaluate((node) => node === document.activeElement), true);
    await pick(page, "It's out of date");
    await code.fill("b2c 9999");
    await send(page);
    await dialog(page).getByText("We can't find that code. It looks like #B2C-0142.").waitFor();
    assert.equal(await code.evaluate((node) => node === document.activeElement), true);
    await code.fill("b2c0142");
    await dialog(page).getByText("A developer adds a new controller route.").waitFor();
    assert.equal(await dialog(page).getByText("We can't find that code.").count(), 0);
    await code.blur();
    assert.equal(await code.inputValue(), "#B2C-0142");
    await shot(page, "contact");
    await send(page);
    await page.getByRole("heading", { name: "Thanks." }).waitFor();
    assert.deepEqual([page.sent[0].ref, page.sent[0].version, "optionOrder" in page.sent[0]], ["#B2C-0142", "1", false]);
    await close(page);
  });

  test("phone: a bottom sheet with 52 px rows; a short drag snaps back, a long one closes", async () => {
    const page = await openReport(Q1, PHONE);
    const popup = await box(dialog(page));
    assert.deepEqual([popup.x, Math.round(popup.width), Math.round(popup.y + popup.height)], [0, 375, 812]);
    assert.ok(popup.height <= 812 * 0.92 + 1);
    for (const row of await dialog(page).locator(".report-row").all()) assert.ok((await box(row)).height >= 52);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
    await shot(page, "phone");
    const drag = async (distance) => {
      const y = (await box(dialog(page))).y + 12;
      await page.mouse.move(187, y);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) {
        await page.mouse.move(187, y + (distance * i) / 8);
        await page.waitForTimeout(30);
      }
      await page.waitForTimeout(60);
      await page.mouse.move(187, y + distance + 1);
      await page.mouse.up();
    };
    await drag(60);
    await page.waitForTimeout(250);
    assert.equal(Math.round((await box(dialog(page))).y), Math.round(popup.y));
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).fill("Typed");
    await page.waitForTimeout(100);
    await drag(400);
    await dialog(page).getByText("Discard your report?").waitFor();
    await dialog(page).getByRole("button", { name: "Keep writing" }).click();
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).fill("");
    await page.waitForTimeout(250);
    await drag(400);
    await dialog(page).waitFor({ state: "detached" });
    await close(page);
  });

  test("phone keyboard: the field and the buttons stay above it", async () => {
    const page = await openReport(Q1, PHONE);
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).focus();
    const KEYBOARD = 320;
    await page.evaluate((height) => {
      Object.defineProperty(window.visualViewport, "height", { configurable: true, value: window.innerHeight - height });
      window.visualViewport.dispatchEvent(new Event("resize"));
    }, KEYBOARD);
    await page.waitForTimeout(250);
    const [button, field] = [await box(dialog(page).getByRole("button", { name: "Send report" })), await box(dialog(page).getByRole("textbox", { name: /Tell us more/ }))];
    assert.ok(button.y + button.height <= 812 - KEYBOARD, `button ends at ${button.y + button.height}`);
    assert.ok(field.y >= 0 && field.y < button.y, `field at ${field.y}`);
    await shot(page, "keyboard");
    await close(page);
  });

  test("reduced motion: nothing animates; 200% zoom: everything reachable", async () => {
    const page = await open(Q1, { reducedMotion: "reduce", viewport: { width: 720, height: 450 } });
    await reportButton(page).click();
    await dialog(page).waitFor();
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.(".report-popup, .report-backdrop")).length);
    assert.equal(moving, 0);
    await dialog(page).getByRole("textbox", { name: /Email/ }).scrollIntoViewIfNeeded();
    assert.ok(await dialog(page).getByRole("button", { name: "Send report" }).isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await close(page);
  });

  test("axe finds nothing serious in the form, its errors and the discard row; nothing asks to sign in", async () => {
    const page = await openReport(Q1);
    await page.addScriptTag({ path: AXE });
    const scan = async (state) => {
      await page.waitForTimeout(250);
      const { violations } = await page.evaluate(() => window.axe.run(".report-popup"));
      assert.deepEqual(violations.filter(({ impact }) => ["serious", "critical"].includes(impact)).map(({ id, nodes }) => `${state}: ${id} ${nodes[0].html}`), []);
    };
    await scan("form");
    assert.doesNotMatch(await dialog(page).textContent(), /sign in|log in|account/i);
    await send(page);
    await dialog(page).getByRole("textbox", { name: /Tell us more/ }).fill("x");
    await scan("errors");
    await page.keyboard.press("Escape");
    await scan("discard");
    await close(page);
  });

  test("the dialog's code is not in the page's first scripts", async () => {
    const page = await browser.newPage();
    const early = [];
    page.on("response", (r) => r.url().endsWith(".js") && early.push(r));
    await page.goto(`${BASE}/${Q1}`, { waitUntil: "load" });
    const sources = await Promise.all(early.splice(0).map((r) => r.text()));
    assert.ok(sources.length > 0);
    assert.equal(sources.some((source) => source.includes("Discard your report?")), false);
    await page.close();
  });
});
