// End-to-end checks for the 10-question check. Needs a running site and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/check.e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const B2C = "b2c-commerce-developer";
const CHECK = `${BASE}/exams/${B2C}/check`;

// navy, sky, pale blue: the only colours a progress segment may have.
const SEGMENT_COLOURS = new Set(["rgb(3, 45, 96)", "rgb(11, 95, 217)", "rgb(227, 239, 255)"]);

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function newContext(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 940 }, ...options });
  context.setDefaultTimeout(20_000);
  return context;
}

async function openCheck(context, url = CHECK) {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.locator(".check-stage .qc-option-hit").first().waitFor();
  return page;
}

const position = async (page) => Number(new URL(page.url()).searchParams.get("q"));
const segments = (page) => page.$$eval(".check-segments li", (items) => items.map((li) => li.dataset.state));
const segmentColours = (page) => page.$$eval(".check-segments li", (items) => items.map((li) => getComputedStyle(li).backgroundColor));

/** Picks the first option (two for "Choose 2") and checks. */
async function answerShown(page) {
  const options = page.locator(".check-stage .qc-option-hit");
  await options.first().click();
  if (await page.locator(".check-stage .qc-choose").count()) await options.nth(1).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.locator(".check-stage .qc-verdict").waitFor();
}

async function goNext(page) {
  const before = await position(page);
  await page.keyboard.press("n");
  await page.waitForURL((url) => Number(url.searchParams.get("q")) === before + 1);
  await page.locator(`.check-stage [data-phase="answering"] .qc-option-hit`).first().waitFor();
}

/** The score on the result page (screen 6), from its screen-reader line "Score: 6 of 10". */
async function rawScore(page) {
  const line = page.getByText(/^Score: \d+ of 10$/).first();
  await line.waitFor({ state: "attached" });
  return Number((await line.textContent()).match(/\d+/)[0]);
}

async function runWholeCheck(page, onStep = async () => {}) {
  for (let i = 1; i <= 10; i++) {
    await onStep(i);
    await answerShown(page);
    if (i < 10) await goNext(page);
  }
  await page.getByRole("button", { name: "See my result →" }).click();
  await page.waitForURL(/\/check\/result\?session=/);
  await rawScore(page);
}

test("a full run of 10 lands on the result, and progress is never green or red", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await runWholeCheck(page, async (step) => {
    await page.waitForTimeout(250); // the 200 ms segment fill
    const states = await segments(page);
    assert.equal(states.filter((s) => s === "answered").length, step - 1, `question ${step}: earlier ones navy`);
    assert.equal(states[step - 1], "current");
    for (const colour of await segmentColours(page)) assert.ok(SEGMENT_COLOURS.has(colour), `segment colour ${colour}`);
    assert.equal(await page.title(), `Question ${step} of 10 · Check · Readyline`);
    assert.equal(await page.locator(".check-count").textContent(), `Question ${step} of 10`);
  });
  const score = await rawScore(page);
  assert.ok(score >= 0 && score <= 10);
  const summary = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).check, `rl:exam:${B2C}`);
  assert.equal(summary.status, "finished");
  assert.equal(summary.score, score);

  // Back into the finished check: it sends you to the result and never turns the record back to "in progress".
  await page.goBack();
  await page.waitForURL(/\/check\/result/);
  await rawScore(page);
  const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).check, `rl:exam:${B2C}`);
  assert.equal(after.status, "finished");
  await context.close();
});

test("the Agentforce check runs end to end too", async () => {
  const context = await newContext();
  const page = await openCheck(context, `${BASE}/exams/agentforce-sales-consultant/check`);
  assert.equal(await page.locator(".check-context-wide").textContent(), "Agentforce Sales Consultant · Check");
  await runWholeCheck(page);
  await context.close();
});

test("refresh restores the same question, before and after checking", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await answerShown(page);
  await goNext(page);
  await page.reload();
  await page.locator(".check-stage .qc-option-hit").first().waitFor();
  assert.equal(await position(page), 2);
  assert.equal(await page.locator(".check-stage .qc-card").getAttribute("data-phase"), "answering");

  await answerShown(page);
  const verdict = await page.locator(".check-stage .qc-verdict").textContent();
  await page.reload();
  await page.locator(".check-stage .qc-verdict").waitFor();
  assert.equal(await position(page), 2);
  assert.equal(await page.locator(".check-stage .qc-verdict").textContent(), verdict);
  assert.ok(await page.getByRole("button", { name: "Next question →" }).isVisible());
  await context.close();
});

test("back shows the previous question read-only; forward returns; the URL can't skip ahead", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await answerShown(page);
  await goNext(page);
  await page.goBack();
  await page.getByText("You've answered this one. Answers can't be changed.").waitFor();
  assert.equal(await position(page), 1);
  const card = page.locator(".check-stage .qc-card");
  assert.equal(await card.getAttribute("data-readonly"), "true");
  assert.equal(await card.getAttribute("data-phase"), "done");
  assert.equal(await page.getByRole("button", { name: "Check answer" }).count(), 0);
  await page.goForward();
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  assert.equal(await position(page), 2);

  await page.goto(`${CHECK}?q=7`);
  await page.locator(".check-stage .qc-option-hit").first().waitFor();
  assert.equal(await position(page), 2, "redirected to the first unanswered question");
  await page.goto(CHECK); // "Continue the check" from the exam page has no ?q=
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  assert.equal(await position(page), 2);
  await context.close();
});

test("Leave goes to the exam page with a toast, and the exam page's record shows a check in progress", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await answerShown(page);
  await page.getByRole("link", { name: "Leave the check" }).click();
  await page.getByText("Saved. Continue any time on this device.").waitFor();
  assert.equal(new URL(page.url()).pathname, `/exams/${B2C}`);
  await page.waitForFunction(() => !location.search.includes("saved"));
  const check = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).check, `rl:exam:${B2C}`);
  // This is what the continue banner (screen 2) reads.
  assert.deepEqual(check, { status: "in_progress", answered: 1 });
  await context.close();
});

test("Leave without Next, then Continue: the next unanswered question, and after the tenth the result", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  const leave = async () => {
    await page.getByRole("link", { name: "Leave the check" }).click();
    await page.waitForURL((url) => url.pathname === `/exams/${B2C}`);
  };
  const resume = async () => {
    await page.reload(); // as someone coming back later
    await page.getByRole("link", { name: "Continue", exact: true }).click();
    await page.locator(".check-stage .qc-option-hit").first().waitFor();
  };
  const phase = () => page.locator(".check-stage .qc-card").getAttribute("data-phase");

  await answerShown(page);
  await page.reload();
  await page.locator(".check-stage .qc-verdict").waitFor();
  assert.equal(await position(page), 1, "a refresh stays on the explanation");
  await leave();
  await resume();
  assert.equal(await position(page), 2);
  assert.equal(await phase(), "answering");
  assert.deepEqual((await segments(page)).slice(0, 3), ["answered", "current", "upcoming"]);

  await answerShown(page);
  await page.goto(CHECK);
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  assert.equal(await position(page), 3, "opening the check itself does the same");
  await page.goto(`${CHECK}?q=1`);
  await page.getByText("You've answered this one. Answers can't be changed.").waitFor();

  await page.goto(CHECK);
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  for (let i = 3; i <= 10; i++) {
    await answerShown(page);
    if (i < 10) await goNext(page);
  }
  await leave();
  await resume();
  assert.equal(await position(page), 10);
  await page.getByRole("button", { name: "See my result →" }).click();
  await page.waitForURL(/\/check\/result\?session=/);
  await context.close();
});

test("Start over begins at question 1, even before the server has heard that the old check is dropped", async () => {
  const context = await newContext();
  await context.route("**/api/check/*/abandon", async (route) => {
    await new Promise((done) => setTimeout(done, 3_000));
    await route.continue().catch(() => {});
  });
  const page = await openCheck(context);
  const old = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).id, `rl:check:${B2C}`);
  const leave = async () => {
    await page.getByRole("link", { name: "Leave the check" }).click();
    await page.waitForURL((url) => url.pathname === `/exams/${B2C}`);
  };
  for (let i = 1; i <= 2; i++) {
    await answerShown(page);
    await goNext(page);
  }
  await leave();
  await page.reload();
  await page.getByRole("link", { name: "Continue", exact: true }).click();
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  assert.equal(await position(page), 3);
  await leave(); // Next keeps this page, with ?q=3
  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByRole("button", { name: "Tap again to start over" }).click();
  await page.waitForURL(/\/check\?q=\d+$/);
  await page.waitForFunction(([key, id]) => ![id, undefined].includes(JSON.parse(localStorage.getItem(key))?.id), [`rl:check:${B2C}`, old]);
  const onScreen = page.locator(".check-page:visible");
  await onScreen.locator(`[data-phase="answering"]`).waitFor();
  assert.equal(await position(page), 1);
  assert.equal(await onScreen.locator(".check-count").textContent(), "Question 1 of 10");
  await page.waitForTimeout(3_500); // the late message arrives, and changes nothing
  await page.reload();
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  assert.equal(await position(page), 1);
  await context.close();
});

test("two tabs: the second shows the notice, and 'Use this tab instead' swaps", async () => {
  const context = await newContext();
  const first = await openCheck(context);
  const second = await context.newPage();
  await second.goto(CHECK);
  const notice = (page) => page.getByText("This check is open in another tab.");
  await notice(second).waitFor();
  await second.getByRole("button", { name: "Use this tab instead" }).click();
  await second.locator(".check-stage .qc-option-hit").first().waitFor();
  await notice(first).waitFor();
  assert.equal(await notice(second).count(), 0);
  await context.close();
});

test("a practice set in another tab never locks the check, not even one with the same name", async () => {
  const context = await newContext();
  const other = await context.newPage();
  await other.goto(`${BASE}/privacy`);
  // What useTabClaim(set, "practice") does: a fresh lock on every heartbeat, and a message when it claims.
  await other.evaluate((set) => {
    const beat = () => localStorage.setItem(`rl:practice-lock:${set}`, JSON.stringify({ tab: "practice-tab", at: Date.now() }));
    beat();
    setInterval(beat, 500);
    setInterval(() => new BroadcastChannel(`rl-practice-${set}`).postMessage({ type: "claim", tab: "practice-tab" }), 500);
  }, B2C);
  const page = await openCheck(context);
  await page.waitForTimeout(2_500);
  assert.equal(await page.getByText("open in another tab").count(), 0);
  const locks = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes("-lock:")).sort());
  assert.deepEqual(locks, [`rl:check-lock:${B2C}`, `rl:practice-lock:${B2C}`]);
  assert.equal(await other.evaluate((key) => JSON.parse(localStorage.getItem(key)).tab, `rl:practice-lock:${B2C}`), "practice-tab");
  await context.close();
});

test("offline: the check waits, says so, and finishes when the connection is back", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await page.locator(".check-stage .qc-option-hit").first().click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByText("You're offline. We'll check it when you're back.").waitFor();
  assert.equal(await page.locator(".check-stage .qc-verdict").count(), 0);
  await context.setOffline(false);
  await page.locator(".check-stage .qc-verdict").waitFor();
  await context.close();
});

test("storage blocked: a warning line, and the check still completes", async () => {
  const context = await newContext();
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
  });
  const page = await openCheck(context);
  await page.getByText("This browser won't keep your progress if you close it.").waitFor();
  await runWholeCheck(page);
  await rawScore(page); // the result comes from the server: nothing was kept here
  await context.close();
});

test("no answer data in any question response or in the page before checking", async () => {
  const context = await newContext();
  const bodies = [];
  context.on("response", async (response) => {
    if (/\/api\/check\/.+\/question\/\d+$/.test(response.url())) bodies.push(await response.text());
  });
  const page = await openCheck(context);
  await answerShown(page); // prefetches question 2
  await goNext(page);
  await page.waitForTimeout(300);
  assert.ok(bodies.length >= 2);
  for (const body of bodies) {
    for (const field of ["correct", "reason", "takeaway", "easyToMixUp", "draft", "verdict"]) {
      assert.ok(!body.includes(`"${field}`), `question response leaks ${field}`);
    }
  }
  const html = await (await context.request.get(CHECK)).text();
  for (const leak of ["correctOptionIds", "Assign it to the category in the catalog assigned to the site", "Shoppers only see categories"]) {
    assert.ok(!html.includes(leak), `page HTML leaks ${leak}`);
  }
  await context.close();
});

test("keyboard only: number keys, Enter, N; Esc does nothing", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await page.keyboard.press("1");
  await page.keyboard.press("Enter");
  await page.locator(".check-stage .qc-verdict").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await position(page), 1, "Esc stays put");
  await page.keyboard.press("Enter");
  await page.waitForURL(/q=2/);
  await page.locator(`.check-stage [data-phase="answering"]`).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.className), "qc-text", "focus moves to the question");
  assert.equal(await page.locator('[aria-live="polite"].sr-only').last().textContent(), "Question 2 of 10");
  await page.keyboard.press("1");
  if (await page.locator(".check-stage .qc-choose").count()) await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await page.locator(".check-stage .qc-verdict").waitFor();
  await page.keyboard.press("N");
  await page.waitForURL(/q=3/);
  await page.keyboard.press("Escape");
  assert.equal(await position(page), 3);
  assert.equal(await page.locator(".check-stage .qc-card").count(), 1);
  await context.close();
});

test("a retake shows its start card and uses new questions", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  const firstRef = await page.locator(".check-stage .qc-ref").textContent();
  await runWholeCheck(page);
  await page.getByRole("link", { name: "Retake with new questions" }).click();
  await page.getByRole("heading", { name: "Retake the check" }).waitFor();
  await page.getByText("New questions this time.").waitFor();
  await page.getByRole("button", { name: "Start" }).click();
  await page.locator(".check-stage .qc-option-hit").first().waitFor();
  assert.equal(await position(page), 1);
  assert.notEqual(await page.locator(".check-stage .qc-ref").textContent(), firstRef, "version B starts with another question");
  await context.close();
});

test("phone: the verdict comes to the top and Next sticks to the bottom", async () => {
  const context = await newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });
  const page = await openCheck(context);
  assert.equal(await page.locator(".check-context-narrow").textContent(), "Check · 1/10");
  await page.locator(".check-stage .qc-option-hit").first().tap();
  await page.getByRole("button", { name: "Check answer" }).tap();
  const bar = page.locator(".check-phone-next");
  await bar.waitFor();
  await page.waitForTimeout(700);
  const box = await bar.boundingBox();
  assert.ok(Math.abs(box.y + box.height - 740) < 2, "bar sits on the bottom edge");
  const verdict = await page.locator(".check-stage .qc-verdict").boundingBox();
  assert.ok(verdict.y >= 56 && verdict.y < 160, `verdict near the top, got ${verdict.y}`);
  await bar.getByRole("button", { name: "Next question →" }).tap();
  await page.waitForURL(/q=2/);
  await context.close();
});

/** What sticks out of its option or of the card, and option texts squeezed into a sliver. */
const misfits = (page) =>
  page.$$eval(".check-stage :is(.qc-text, .qc-option-text, .qc-ruleout, .qc-reason-text, .qc-mixup)", (items) =>
    items
      .filter((el) => el.checkVisibility())
      .filter((el) => {
        const box = (el.closest(".qc-option") ?? el.closest(".qc-card")).getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(el);
        const isSliver = el.matches(".qc-option-text") && el.textContent.length > 12 && el.getBoundingClientRect().width < 90;
        return isSliver || [el, text].some((part) => part.getBoundingClientRect().right > box.right + 1);
      })
      .map((el) => `${el.className}: ${el.textContent.slice(0, 50)}`),
  );

for (const width of [320, 375]) {
  test(`phone, ${width} px: long code and every answer stay inside their row, in both versions`, async () => {
    const context = await newContext({ viewport: { width, height: 740 }, hasTouch: true, isMobile: true });
    const page = await openCheck(context);
    const look = async (i) => {
      assert.deepEqual(await misfits(page), [], `question ${i}, before`);
      await answerShown(page);
      assert.deepEqual(await misfits(page), [], `question ${i}, checked`);
      if (i < 10) await goNext(page);
    };
    for (let i = 1; i <= 10; i++) await look(i);
    await page.getByRole("button", { name: "See my result →" }).click();
    await rawScore(page);
    await page.getByRole("link", { name: "Retake with new questions" }).click();
    await page.getByRole("button", { name: "Start" }).click();
    await page.locator(".check-stage .qc-option-hit").first().waitFor();
    for (let i = 1; i <= 10; i++) await look(i);
    await context.close();
  });
}

test("no layout shift between questions", async () => {
  const context = await newContext();
  await context.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const page = await openCheck(context);
  for (let i = 0; i < 3; i++) {
    await answerShown(page);
    await goNext(page);
  }
  await page.waitForTimeout(400);
  const cls = await page.evaluate(() => window.__cls);
  assert.ok(cls < 0.005, `CLS ${cls}`);
  await context.close();
});

test("axe: no serious or critical violations, before and after checking", async () => {
  const context = await newContext();
  const page = await openCheck(context);
  await page.addScriptTag({ path: AXE });
  const scan = async () => {
    const { violations } = await page.evaluate(() => window.axe.run(document.querySelector(".check-page")));
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
  };
  assert.deepEqual(await scan(), []);
  await answerShown(page);
  await page.waitForTimeout(300);
  assert.deepEqual(await scan(), []);
  await context.close();
});
