// End-to-end checks for a mock's result (screen 26). Needs a running dev site, because the samples and the sign-in
// links exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/mock-result.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MOCKS = `${BASE}/exams/b2c-commerce-developer/mocks`;
const SAMPLES = {
  "sample-1": "Not yet. One good mock so far.",
  "sample-2": "Not yet. Setup is under 60%.",
  "sample-3": "Ready. Two good mocks, no weak section.",
  "sample-below": "Not yet. You're 10 below the ready line.",
  "sample-old": "Not yet. Your latest mock is 16 days old.",
  "sample-used": "Not yet. Your latest mock is 16 days old.",
  "sample-soon": "Not yet. Setup is under 60%.",
  "sample-earlier": "Not yet. Setup is under 60%.",
};
const PLAYING = '.mock-result-in[data-intro="play"]';

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function signedOut(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  context.setDefaultTimeout(20_000);
  return context;
}

/** A browser signed in as a new learner. */
async function newContext(options) {
  const context = await signedOut(options);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `result-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return context;
}

const newMock = async (context, data = {}) => BASE + (await (await context.request.post(`${BASE}/api/mocks`, { data })).json()).url;
const title = (page) => page.locator("main.mock-result h1");
const text = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();
const isPlaying = async (page) => (await page.locator(PLAYING).count()) > 0;

/** In the mock, with the finish dialog open and "Submit my mock" focused. */
async function readyToSubmit(options, prepare) {
  const context = await newContext(options);
  if (prepare) await context.addInitScript(prepare);
  const page = await context.newPage();
  const url = await newMock(context);
  await page.goto(url);
  await page.locator(".mock-exam-stage .qc-option-hit").first().waitFor();
  // The first result a dev server builds is slow; the motion must not wait for that.
  await context.request.get(`${MOCKS}/sample-2/result`);
  await page.getByRole("button", { name: "Finish" }).click();
  const submit = page.getByRole("button", { name: "Submit my mock" });
  await submit.focus();
  return { context, page, url, submit };
}

describe("the mock result", { concurrency: 3 }, () => {
  it("submitting a mock leads here, with the motion once and the focus on the answer", async () => {
    const { context, page, url, submit } = await readyToSubmit();
    await submit.click();
    await page.locator(PLAYING).waitFor();
    const start = Date.now();
    assert.equal(await text(title(page)), "Not yet. Setup is under 60%.", "the answer is there from the start");
    assert.equal(await title(page).evaluate((h1) => h1 === document.activeElement), true);
    await page.locator(PLAYING).waitFor({ state: "detached" });
    assert.ok(Date.now() - start < 2000, "the motion takes under 2 s");
    assert.equal(page.url(), `${url}/result`);
    assert.equal(await page.title(), "Mock 2 result · Readyline");
    assert.match(await page.locator("main.mock-result").textContent(), /Score: 47 of 60\. Pass mark 39\. Ready line 45\./);

    await page.reload();
    await title(page).waitFor();
    assert.equal(await isPlaying(page), false, "not after a refresh");
    await page.goto(url);
    await page.waitForURL(`${url}/result`);
    await title(page).waitFor();
    await page.waitForTimeout(300);
    assert.equal(await isPlaying(page), false, "not on a second visit from inside the site");
    await context.close();
  });

  it("Back from another page doesn't play it again", async () => {
    const { context, page, url, submit } = await readyToSubmit();
    await submit.click();
    await page.locator(PLAYING).waitFor();
    await page.locator(PLAYING).waitFor({ state: "detached" });
    await page.locator("main.mock-result").getByRole("link", { name: "Practise Setup" }).click();
    await page.waitForURL("**/practice?section=setup");
    await page.goBack();
    await page.waitForURL(`${url}/result`);
    await title(page).waitFor();
    assert.equal(await isPlaying(page), false);
    await context.close();
  });

  for (const [name, skip] of Object.entries({
    tap: async (page) => {
      const box = await page.locator(".mock-result-next .mock-result-button").boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    },
    key: (page) => page.keyboard.press("Shift"),
    wheel: (page) => page.mouse.wheel(0, 40),
  }))
    it(`a ${name} skips the motion and does nothing else`, async () => {
      const { context, page, url, submit } = await readyToSubmit();
      await page.mouse.move(400, 500);
      await submit.press("Enter");
      await page.locator(PLAYING).waitFor();
      const start = Date.now();
      await skip(page);
      await page.locator(PLAYING).waitFor({ state: "detached" });
      assert.ok(Date.now() - start < 1200, "it ended before its own end");
      await page.waitForTimeout(300);
      assert.equal(page.url(), `${url}/result`);
      await context.close();
    });

  it("an Enter still held from the submit button doesn't skip", async () => {
    const { context, page } = await readyToSubmit();
    await page.keyboard.down("Enter");
    await page.locator(PLAYING).waitFor();
    await page.keyboard.down("Enter"); // a repeat
    await page.waitForTimeout(100);
    assert.equal(await isPlaying(page), true);
    await page.keyboard.up("Enter");
    await context.close();
  });

  it("reduced motion: finished from the first frame", async () => {
    const { context, page, submit } = await readyToSubmit({ reducedMotion: "reduce" });
    await submit.click();
    await title(page).waitFor();
    assert.equal(await page.locator("main.mock-result").evaluate((main) => main.getAnimations({ subtree: true }).length), 0);
    await context.close();
  });

  it("blocked storage: the result opens finished", async () => {
    const block = () => {
      const { getItem } = Storage.prototype;
      Storage.prototype.getItem = function (key) {
        if (key.startsWith("rl:mock-result")) throw new DOMException("blocked", "SecurityError");
        return getItem.call(this, key);
      };
    };
    const { context, page, submit } = await readyToSubmit({}, block);
    await submit.click();
    await title(page).waitFor();
    assert.equal(await isPlaying(page), false);
    await context.close();
  });

  it("before the mock is finished, the address leads back to it and tells nothing", async () => {
    const context = await newContext();
    for (const secondsLeft of [600, 0]) {
      const url = await newMock(context, { secondsLeft });
      const response = await context.request.get(`${url}/result`, { maxRedirects: 0 });
      const body = await response.text();
      assert.ok(response.status() === 307 || body.includes(new URL(url).pathname), "it redirects");
      assert.doesNotMatch(body, /Not yet|under 60%|Under 60%|47 of 60|Application development|Data management|below the|above the/);
    }
    await context.close();
  });

  it("the finished page carries no question", async () => {
    const context = await newContext();
    const url = await newMock(context);
    await context.request.post(`${url.replace(/\/exams\/.*\/mocks/, "/api/mocks")}/finish`, { data: { changes: [], reason: "submit" } });
    const body = await (await context.request.get(`${url}/result`)).text();
    assert.match(body, /Setup is under 60%/);
    assert.doesNotMatch(body, /#B2C-|sneakers/);
    await context.close();
  });

  it("someone else's mock, an unknown one and a signed-out visitor", async () => {
    const [owner, other, visitor] = [await newContext(), await newContext(), await signedOut()];
    const url = await newMock(owner);
    for (const address of [`${url}/result`, `${MOCKS}/${randomUUID()}/result`, `${MOCKS}/sample-9/result`]) {
      const page = await other.newPage();
      const response = await page.goto(address);
      assert.equal(response.status(), 404, address);
      await page.close();
    }
    const page = await visitor.newPage();
    await page.goto(`${MOCKS}/sample-2/result`);
    assert.match(page.url(), /\/login\?next=.*sample-2/);
    for (const context of [owner, other, visitor]) await context.close();
  });

  it("every sample says its answer, fits every width, and has no serious accessibility problem", async () => {
    const context = await newContext();
    const page = await context.newPage();
    for (const [name, answer] of Object.entries(SAMPLES)) {
      await page.goto(`${MOCKS}/${name}/result`);
      await page.getByRole("heading", { name: answer, exact: true }).waitFor();
      for (const width of [320, 375, 720, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const found = await page.evaluate(() => {
          const boxes = (selector) => [...document.querySelectorAll(selector)].map((node) => node.getBoundingClientRect());
          const [pass, ready] = boxes(".mock-result-mark");
          const small = [...document.querySelectorAll("main *")].filter((node) => node.textContent.trim() && parseFloat(getComputedStyle(node).fontSize) < 13);
          const low = [...document.querySelectorAll("main a")].filter((node) => node.getBoundingClientRect().height < 44);
          return {
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            small: small.map((node) => node.className),
            low: low.map((node) => node.textContent),
            overlap: pass.bottom > ready.top && pass.right > ready.left && ready.right > pass.left,
          };
        });
        assert.deepEqual(found, { sideways: 0, small: [], low: [], overlap: false }, `${name} at ${width}`);
      }
      await page.addScriptTag({ path: AXE });
      const problems = await page.evaluate(async () =>
        (await window.axe.run("main")).violations.filter(({ impact }) => impact === "serious" || impact === "critical").map(({ id, nodes }) => `${id}: ${nodes[0].html.slice(0, 160)}`),
      );
      assert.deepEqual(problems, [], name);
    }
    await context.close();
  });

  it("Tab reaches only the next step and the two ways to look back", async () => {
    const context = await newContext();
    const page = await context.newPage();
    await page.goto(`${MOCKS}/sample-soon/result`);
    await title(page).focus();
    const reached = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      reached.push(await page.evaluate(() => document.activeElement.textContent));
    }
    assert.deepEqual(reached, ["Move my exam date", "Make the best of the days left", "See all 60 questions", "Gap report"]);
    await context.close();
  });

  it("still scoring: the page holds its shape, and nothing jumps when the result arrives", async () => {
    for (const width of [375, 1440]) {
      const context = await newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.shift = 0;
        new PerformanceObserver((list) => list.getEntries().forEach(({ value }) => (window.shift += value))).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(`${MOCKS}/sample-scoring/result`, { waitUntil: "commit" });
      await page.getByRole("status").getByRole("heading", { name: "Counting your answers…" }).waitFor();
      await page.getByRole("heading", { name: "Not yet. Setup is under 60%." }).waitFor();
      await page.waitForTimeout(300);
      const shift = await page.evaluate(() => window.shift);
      assert.ok(shift < 0.1, `layout shift ${shift} at ${width}`);
      assert.equal(await page.locator("main h1:visible").count(), 1);
      await context.close();
    }
  });

  it("a result that can't be read says the answers are safe, and “Try again” brings it", async () => {
    const context = await newContext();
    const page = await context.newPage();
    // The title and the page both read the attempt, but only the page loads the result, so the first visit fails.
    await page.goto(`${MOCKS}/sample-failed/result`);
    await page.getByRole("heading", { name: "We have your answers." }).waitFor();
    await page.getByText("The result will be here shortly.").waitFor();
    assert.equal(await page.getByText("The four rules").count(), 0);
    await page.getByRole("button", { name: "Try again" }).click();
    await page.getByRole("heading", { name: "Not yet. Setup is under 60%." }).waitFor();
    await context.close();
  });
});
