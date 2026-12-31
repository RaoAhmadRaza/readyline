// End-to-end checks for reporting a mock's question. Needs a running dev site and Playwright, like mock-exam.e2e.mjs:
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/mock-reports.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";

const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MARKED = "The marked answer is wrong";

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

/** A new learner, or a visitor without a login. Each has an address of its own, because reports are limited by address. */
async function visitor({ isSignedIn = true } = {}) {
  const part = () => Math.floor(Math.random() * 254) + 1;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { "x-forwarded-for": `10.${part()}.${part()}.${part()}` } });
  context.setDefaultTimeout(30_000);
  if (isSignedIn) {
    const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `report-${randomUUID()}@example.com`, intent: "log-in" } });
    await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  }
  return context;
}

async function newMock(context) {
  const { url } = await (await context.request.post(`${BASE}/api/mocks`, { data: {} })).json();
  const { questions } = await (await context.request.get(`${BASE}/api/mocks/${url.split("/").at(-1)}/questions?from=1&count=10`)).json();
  return { url, api: `${BASE}/api/mocks/${url.split("/").at(-1)}`, questions: questions.map(({ question }) => question) };
}

const bodyFor = (question, change = {}) => ({
  reportId: randomUUID(), kind: "question", ref: question.ref, version: question.version, optionOrder: question.options.map(({ id }) => id),
  chosenOptionId: null, context: "mock", reason: "confusing", pageUrl: "/exams/b2c-commerce-developer/mocks/x", sentAt: new Date().toISOString(), ...change,
});
const send = async (context, body) => {
  const response = await context.request.post(`${BASE}/api/reports`, { data: body });
  return [response.status(), await response.json()];
};

/** Reports the open question with the dialog, and returns the reasons it offered and what the server said. */
async function reportOpenQuestion(page) {
  const answered = page.waitForResponse((response) => response.url().endsWith("/api/reports"));
  await page.getByRole("button", { name: "Report this question" }).click();
  const dialog = page.getByRole("dialog");
  // allInnerTexts() doesn't wait: the dialog can still be opening.
  await dialog.locator(".report-row").first().waitFor();
  const reasons = await dialog.locator(".report-row").allInnerTexts();
  await dialog.getByLabel("The question is confusing").check();
  await dialog.getByRole("button", { name: "Send report" }).click();
  await dialog.getByRole("heading", { name: "Thanks." }).waitFor();
  const response = await answered;
  const said = [response.status(), await response.json()];
  await dialog.getByRole("button", { name: "Done" }).click();
  await page.locator(".qc-reported").waitFor();
  return { reasons, said };
}

describe("reporting a mock's question", () => {
  it("during the mock: it is stored, and no marked answer is mentioned; after it, the reason is back", async () => {
    const context = await visitor();
    const { url, api } = await newMock(context);
    const page = await context.newPage();
    await page.goto(BASE + url);
    const during = await reportOpenQuestion(page);
    assert.deepEqual(during.said, [201, { success: true }]);
    assert.equal(during.reasons.length, 5);
    assert.ok(!during.reasons.includes(MARKED));

    assert.ok((await context.request.post(`${api}/finish`, { data: { changes: [], reason: "submit" } })).ok());
    await page.goto(`${BASE}${url}/result/questions?q=33`);
    const later = await reportOpenQuestion(page);
    assert.deepEqual(later.said, [201, { success: true }]);
    assert.ok(later.reasons.includes(MARKED));
    await context.close();
  });

  it("only the learner's own mock counts: everyone else gets the same answer as for a code that doesn't exist", async () => {
    const [owner, learner, guest] = [await visitor(), await visitor(), await visitor({ isSignedIn: false })];
    const { questions } = await newMock(owner);
    const body = () => bodyFor(questions[0]);
    const unknown = await send(owner, bodyFor(questions[0], { ref: "#B2C-9999" }));
    assert.deepEqual(unknown, [404, { success: false, error: "Not found." }]);
    for (const context of [learner, guest]) assert.deepEqual(await send(context, body()), unknown);
    assert.equal((await send(owner, body()))[0], 201);
    for (const context of [owner, learner, guest]) await context.close();
  });

  it("the public lookup finds no mock question, for its owner either", async () => {
    const context = await visitor();
    const { questions } = await newMock(context);
    for (const n of [1, 5, 10]) {
      const response = await context.request.get(`${BASE}/api/questions/lookup?ref=${encodeURIComponent(questions[n - 1].ref)}`);
      assert.deepEqual([response.status(), await response.json()], [404, { success: false, error: "Not found." }], `${n}`);
    }
    await context.close();
  });
});
