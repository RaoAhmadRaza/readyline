// End-to-end checks for looking back at a mock, and its gap report (screen 27). Needs a running dev site, because the
// samples and the sign-in links exist only there, and Playwright (not installed by the project):
//   PLAYWRIGHT_ROOT=<folder with playwright in node_modules> BASE_URL=http://localhost:3000 \
//     node --test tests/e2e/look-back.e2e.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import "../helpers/resolve-ts.mjs";

const { mockItems } = await import("@/mocks/mock-exam/bank");
const require = createRequire(`${process.env.PLAYWRIGHT_ROOT ?? process.cwd()}/package.json`);
const { chromium } = require("playwright");
const AXE = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MOCKS = `${BASE}/exams/b2c-commerce-developer/mocks`;
const questions = (name, query = "") => `${MOCKS}/${name}/result/questions${query}`;
const report = (name) => `${MOCKS}/${name}/result/report`;
const PHONE = { viewport: { width: 375, height: 800 } };
const SAMPLES = ["sample-1", "sample-2", "sample-3", "sample-perfect", "sample-no-flags", "sample-corrected", "sample-ended"];

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

async function signedIn(options) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
  context.setDefaultTimeout(20_000);
  const sent = await context.request.post(`${BASE}/api/auth/email-link`, { data: { email: `look-${randomUUID()}@example.com`, intent: "log-in" } });
  await context.request.get((await sent.json()).devLink, { maxRedirects: 0 });
  return { context, page: await context.newPage() };
}
async function open(name, query, options) {
  const { context, page } = await signedIn(options);
  await goTo(page, questions(name, query));
  return { context, page };
}
async function goTo(page, url) {
  await page.goto(url);
  await main(page).waitFor();
  // The server sends the buttons before React listens to them, and a press in between does nothing.
  await until(() => page.evaluate(() => Object.keys(document.querySelector(".look-back-show")).some((key) => key.startsWith("__reactProps"))), "the page never got its scripts");
}

const main = (page) => page.locator("main.look-back");
const show = (page, name) => main(page).getByRole("group", { name: "Show" }).getByRole("button", { name: new RegExp(`^${name}`) });
const row = (page, n) => main(page).locator(`.look-back-row[data-n="${n}"]`);
const rows = (page) => main(page).locator(".look-back-row").evaluateAll((all) => all.map((element) => Number(element.dataset.n)));
const place = (page) => main(page).locator(".look-back-moves span").textContent();
const next = (page) => main(page).getByRole("button", { name: "Next", exact: true });
const toList = (page) => main(page).getByRole("button", { name: "All questions" });
const heading = (page) => main(page).locator(".look-back-question h2");
const shows = (page, n) => until(async () => (await heading(page).textContent()) === `Question ${n} of 60`, `question ${n} never showed`);
const answered = (page, n) => main(page).locator(".look-back-question .qc-option-hit").first().waitFor().then(() => shows(page, n));
const query = (page) => new URL(page.url()).search;
const words = async (locator) => (await locator.innerText()).replace(/\s+/g, " ").trim();
const chosen = (page) => main(page).locator(".look-back-question input").evaluateAll((all) => all.map(({ checked }) => checked));
async function until(check, message, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 100))) if (await check()) return;
  assert.fail(message);
}

describe("looking back at a mock", { concurrency: 2 }, () => {
  it("the real path: submit, all 60 questions, back, and the gap report", async () => {
    const { context, page } = await signedIn();
    const { url } = await (await context.request.post(`${BASE}/api/mocks`, { data: { secondsLeft: 1300 } })).json();
    const attempt = url.split("/").at(-1);
    // Not before it is finished.
    assert.equal((await context.request.get(`${BASE}/api/mocks/${attempt}/review/1`)).status(), 409);
    for (const url of [questions(attempt), report(attempt)]) {
      await page.goto(url);
      await page.waitForURL(`${MOCKS}/${attempt}`);
    }
    await page.locator(".mock-exam-stage .qc-option-hit").first().waitFor();
    await until(async () => {
      if (!(await page.getByRole("dialog").count())) await page.getByRole("button", { name: "Finish" }).click();
      return (await page.getByRole("button", { name: "Submit my mock" }).count()) > 0;
    }, "the finish dialog never opened");
    await page.getByRole("button", { name: "Submit my mock" }).click();
    await page.waitForURL(`${MOCKS}/${attempt}/result`);

    await page.getByRole("link", { name: "See all 60 questions" }).click();
    await page.waitForURL(questions(attempt));
    await main(page).waitFor();
    assert.equal(await page.title(), "Mock 2 questions · Readyline");
    assert.equal(await main(page).locator("h1").textContent(), "Mock 2: all 60 questions");
    assert.deepEqual(await main(page).locator(".look-back-show").allTextContents(), ["All 60", "Wrong 10", "Blank 3", "Flagged 5"]);
    await main(page).getByRole("link", { name: "Back to result" }).click();
    await page.waitForURL(`${MOCKS}/${attempt}/result`);

    await page.getByRole("link", { name: "Gap report" }).click();
    await page.waitForURL(report(attempt));
    const sheet = page.locator(".gap-report-sheet");
    await sheet.waitFor();
    const text = await words(sheet);
    for (const part of ["Not yet. Setup is under 60%.", "47 of 60. 8 above the pass mark, 2 above the ready line.", "4 of 7", "Under 60% 57%", "26 of 32", "11 of 14", "6 of 7", "Code versions", "Controllers and routes", "ISML templates"]) {
      assert.ok(text.includes(part), part);
    }
    assert.doesNotMatch(text, /today/i);
    await context.close();
  });

  it("the filters, the sections and the address", async () => {
    const { context, page } = await open("sample-2", "");
    assert.equal(await show(page, "Wrong").getAttribute("aria-pressed"), "true");
    const wrong = await rows(page);
    assert.equal(wrong.length, 10);
    await answered(page, wrong[0]);
    assert.equal(await place(page), "1 of 10 wrong");

    await show(page, "Blank").click();
    await until(async () => (await rows(page)).length === 3, "the blank ones");
    assert.match(query(page), /show=blank/);
    await row(page, 46).click();
    await answered(page, 46);
    await show(page, "All").click();
    await until(async () => (await rows(page)).length === 60, "all of them");
    const isInList = () => row(page, 46).evaluate((element) => {
      const [line, box] = [element.getBoundingClientRect(), element.closest("nav").getBoundingClientRect()];
      return line.top >= box.top - 1 && line.bottom <= box.bottom + 1;
    });
    await until(isInList, "the list doesn't show the open question", 2000);

    await main(page).getByRole("combobox", { name: "Section" }).selectOption({ label: "Setup" });
    await until(async () => (await rows(page)).length === 7, "Setup has 7");
    assert.match(query(page), /section=setup/);
    await page.reload();
    await main(page).waitFor();
    assert.equal((await rows(page)).length, 7, "a refresh keeps the filter");

    // A filter with nothing in it.
    for (const name of ["Flagged", "Blank"]) {
      await goTo(page, questions("sample-2", `?show=${name.toLowerCase()}&section=setup`));
      if ((await rows(page)).length) continue;
      await main(page).getByText(`No ${name.toLowerCase()} questions in Setup.`).waitFor();
      await main(page).getByRole("button", { name: "Show all" }).click();
      await until(async () => (await rows(page)).length === 60, "Show all shows all");
    }
    await context.close();
  });

  it("one arrow press moves one question, wherever the focus is, and never changes an answer", async () => {
    const { context, page } = await open("sample-2", "");
    const wrong = await rows(page);
    await answered(page, wrong[0]);
    const spots = {
      "the page": () => page.evaluate(() => document.activeElement?.blur()),
      "a row": () => main(page).locator(".look-back-row[aria-current]").focus(),
      "the question": () => main(page).locator(".look-back-panel").focus(),
      "an option": () => main(page).locator(".look-back-question input").first().evaluate((input) => input.focus()),
      "a button": () => next(page).focus(),
      "a filter": () => show(page, "Wrong").focus(),
    };
    for (const [name, focus] of Object.entries(spots)) {
      await answered(page, wrong[0]);
      const before = await chosen(page);
      await focus();
      await page.keyboard.press("ArrowRight");
      await answered(page, wrong[1]);
      await page.waitForTimeout(150);
      assert.equal(await place(page), "2 of 10 wrong", name);
      await page.keyboard.press("ArrowLeft");
      await answered(page, wrong[0]);
      assert.deepEqual(await chosen(page), before, `${name}: the answer is the same`);
    }
    // Number keys and the option keys do nothing either.
    const before = await chosen(page);
    for (const key of ["1", "2", "3", "4", "Enter", "ArrowDown", "ArrowUp", "x", "f"]) await page.keyboard.press(key);
    assert.deepEqual(await chosen(page), before);
    await shows(page, wrong[0]);

    // It stops at both ends, and leaves the section list alone.
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(150);
    assert.equal(await place(page), "1 of 10 wrong");
    assert.equal(await main(page).getByRole("button", { name: "Previous" }).getAttribute("aria-disabled"), "true");
    await main(page).getByRole("combobox").focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
    assert.match(await place(page), /^1 of /);
    await context.close();
  });

  it("the keyboard alone reaches everything, in order", async () => {
    const { context, page } = await open("sample-2", "?show=blank");
    await answered(page, (await rows(page))[0]);
    const seen = [];
    await main(page).getByRole("link", { name: "Back to result" }).focus();
    for (let i = 0; i < 40; i++) {
      const here = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element?.closest("main.look-back")) return null;
        const ring = element.closest(".qc-option, .look-back-section") ?? element; // these show it around the whole row
        const hasRing = [element, ring].some((shown) => getComputedStyle(shown).outlineStyle !== "none" || getComputedStyle(shown).boxShadow !== "none");
        return { name: (element.getAttribute("aria-label") ?? element.textContent).replace(/\s+/g, " ").trim(), hasRing };
      });
      if (!here) break;
      assert.ok(here.hasRing, `${here.name} shows no focus`);
      seen.push(here.name);
      await page.keyboard.press("Tab");
    }
    const at = (pattern) => seen.findIndex((name) => pattern.test(name));
    const order = [/Back to result/, /^All 60/, /^Flagged 5/, /^Section$/, /Question \d+, blank/, /^Practise this/, /^Previous$/, /^Next$/].map(at);
    assert.ok(order.every((index, i) => index >= 0 && (i === 0 || index > order[i - 1])), `${order}: ${seen.join(" | ")}`);
    await context.close();
  });

  it("a wrong, a right, a blank and a corrected question say so", async () => {
    const { context, page } = await open("sample-2", "?q=11");
    await answered(page, 11);
    const body = () => words(main(page).locator(".look-back-panel"));
    assert.match(await body(), /Not quite\. The right answer is [A-F]\./);
    await main(page).getByRole("link", { name: "Practise this section" }).waitFor();
    assert.equal(await main(page).locator(".look-back-corrected").count(), 0);
    assert.doesNotMatch(await body(), /Check answer|I don.t know/);

    await goTo(page, questions("sample-2", "?show=blank"));
    const [blank] = await rows(page);
    await answered(page, blank);
    assert.match(await body(), /You left this blank\. The right answers? (is|are) [A-F]/);
    assert.equal((await chosen(page)).filter(Boolean).length, 0);
    const { options } = mockItems().find(({ n }) => n === blank);
    const text = await body();
    for (const { reason } of options) assert.ok(text.includes(reason.replace(/`/g, "")), reason);

    await goTo(page, questions("sample-2", "?q=1"));
    await answered(page, 1);
    assert.match(await body(), /Correct\./);
    assert.equal(await main(page).getByRole("link", { name: /^Practise this/ }).count(), 0);

    await goTo(page, questions("sample-corrected", "?q=11"));
    await answered(page, 11);
    assert.equal(await words(main(page).locator(".look-back-corrected")), "Corrected on 20 January. Your score was updated. See corrections");
    await context.close();
  });

  it("nothing wrong, no flags, and access that has ended", async () => {
    const { context, page } = await open("sample-perfect", "");
    await main(page).getByText("Nothing wrong in this mock.").waitFor();
    assert.equal((await rows(page)).length, 60);
    await goTo(page, questions("sample-no-flags", "?show=flagged"));
    await main(page).getByText("No flagged questions.").waitFor();

    const asked = [];
    page.on("request", (request) => /\/review\//.test(request.url()) && asked.push(request.url()));
    await page.goto(questions("sample-ended"));
    await main(page).getByText(/^Your access ended on 4 January/).waitFor();
    assert.equal(await main(page).locator(".look-back-row, .qc-card").count(), 0);
    const html = await page.content();
    for (const { text, options } of mockItems()) for (const secret of [text, options[0].reason]) assert.ok(!html.includes(secret), secret);
    assert.deepEqual(asked, []);
    assert.equal((await context.request.get(`${BASE}/api/mocks/sample-ended/review/1`)).status(), 403);
    await context.close();
  });

  it("phone: Back returns to the same row and scroll place, also after three times Next", async () => {
    const { context, page } = await open("sample-2", "?show=all", PHONE);
    assert.equal(await main(page).locator(".look-back-panel").isVisible(), false, "the list alone");
    for (const [leave, steps] of [["button", 0], ["browser", 3]]) {
      await row(page, 30).scrollIntoViewIfNeeded();
      const scroll = await page.evaluate(() => scrollY);
      assert.ok(scroll > 500);
      await row(page, 30).click();
      await answered(page, 30);
      assert.equal(await row(page, 30).isVisible(), false, "the question takes the place of the list");
      assert.equal(await page.evaluate(() => scrollY), 0);
      for (let i = 1; i <= steps; i++) {
        await next(page).click();
        await answered(page, 30 + i);
      }
      if (leave === "button") await toList(page).click();
      else await page.goBack();
      await row(page, 30 + steps).waitFor();
      await until(() => row(page, 30 + steps).evaluate((element) => element === document.activeElement), "the focus is not on the last question");
      const back = await page.evaluate(() => scrollY);
      assert.ok(Math.abs(back - scroll) < 5 || steps > 0, `from ${scroll} to ${back}`);
      const box = await row(page, 30 + steps).boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= 800, "the row is on screen");
      assert.doesNotMatch(query(page), /q=/);
    }
    // Opened by its address there is no list to go back to in the history, and the button still leads there.
    await goTo(page, questions("sample-2", "?show=all&q=30"));
    await answered(page, 30);
    await toList(page).click();
    await row(page, 30).waitFor();
    await context.close();
  });

  it("offline: what was opened still shows, another says so, and opens by itself", async () => {
    const { context, page } = await open("sample-2", "");
    const wrong = await rows(page);
    await answered(page, wrong[0]);
    await page.waitForTimeout(1500); // the next one is fetched ahead
    await context.setOffline(true);
    await next(page).click();
    await answered(page, wrong[1]);
    await row(page, wrong[6]).click();
    await main(page).getByText("Connect to open this question.").waitFor();
    await main(page).getByText("Questions you already opened still show.").waitFor();
    await row(page, wrong[0]).click();
    await answered(page, wrong[0]);
    await row(page, wrong[6]).click();
    await main(page).getByText("Connect to open this question.").waitFor();
    await context.setOffline(false);
    await answered(page, wrong[6]);
    await context.close();
  });

  it("a slow answer never takes the place of a newer question", async () => {
    const { context, page } = await open("sample-2", "");
    const wrong = await rows(page);
    await answered(page, wrong[0]);
    await page.route(`**/review/${wrong[5]}`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    await row(page, wrong[5]).click();
    await main(page).locator(".look-back-waiting[aria-busy=true]").waitFor();
    await shows(page, wrong[5]);
    await row(page, wrong[8]).click();
    await answered(page, wrong[8]);
    await page.waitForTimeout(2500);
    await shows(page, wrong[8]);
    await context.close();
  });

  it("a question that can't be opened can be tried again", async () => {
    const { context, page } = await signedIn();
    await page.goto(questions("sample-failed"));
    await page.getByText("We have your answers.").waitFor(); // the page itself fails first
    await goTo(page, questions("sample-failed"));
    const wrong = await rows(page);
    await row(page, wrong[4]).click();
    await main(page).getByText("We couldn't open this question.").waitFor();
    for (let i = 0; i < 3 && (await main(page).getByRole("button", { name: "Try again" }).count()); i++) {
      await main(page).getByRole("button", { name: "Try again" }).click();
      await page.waitForTimeout(1000);
    }
    await answered(page, wrong[4]);
    await context.close();
  });

  it("someone else's mock, an unknown one and a wrong number are not found", async () => {
    const { context, page } = await signedIn();
    const get = (path) => context.request.get(`${BASE}/api/mocks/${path}`);
    const missing = [];
    for (const path of ["nope/review/1", "sample-2/review/0", "sample-2/review/61", "sample-2/review/x"]) {
      const response = await get(path);
      missing.push([response.status(), await response.text()]);
    }
    assert.deepEqual(missing.map(([status]) => status), [404, 404, 404, 404]);
    assert.equal(new Set(missing.map(([, body]) => body)).size, 1, "always the same words");
    assert.match((await get("sample-2/review/1")).headers()["cache-control"], /no-store/);
    for (const url of [questions("nope"), report("nope")]) {
      await page.goto(url);
      await page.getByText(/not found|isn.t here|can.t find/i).first().waitFor();
    }
    const stranger = await browser.newContext();
    assert.equal((await stranger.request.get(`${BASE}/api/mocks/sample-2/review/1`)).status(), 401);
    await stranger.close();
    await context.close();
  });

  it("the gap report prints on one A4 page, without menu, buttons or questions", async () => {
    const { context, page } = await signedIn();
    const pages = async (format) => ((await page.pdf({ format, preferCSSPageSize: false })).toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    await page.goto(report("sample-2"));
    await page.locator(".gap-report-sheet").waitFor();
    assert.deepEqual([await pages("A4"), await pages("Letter")], [1, 1]);
    assert.ok((await pages("A5")) <= 2);
    await page.emulateMedia({ media: "print" });
    const shown = await page.evaluate(() => {
      const isShown = (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
      return {
        others: [...document.querySelectorAll("header, nav, button, footer:not(.gap-report-foot), .gap-report-back")].filter(isShown).map(({ outerHTML }) => outerHTML.slice(0, 80)),
        split: [...document.querySelectorAll(".gap-report-table tr, .gap-report-steps li")].filter((element) => !element.closest("thead") && getComputedStyle(element).breakInside !== "avoid").length,
        text: document.body.innerText,
      };
    });
    assert.deepEqual([shown.others, shown.split], [[], 0]);
    assert.match(shown.text, /Not affiliated with Salesforce\./);
    const html = await page.content();
    for (const { ref, text } of mockItems()) assert.ok(!html.includes(ref) && !html.includes(text), ref);
    await context.close();
  });

  for (const [name, options] of [
    ...[320, 375, 768, 1024, 1440].map((width) => [`${width} px`, { viewport: { width, height: 800 } }]),
    ["1440 px at 200% zoom", { viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 }],
  ]) {
    it(`fits ${name}: no sideways scrolling, small text, small targets or covered buttons`, async () => {
      const { context, page } = await signedIn(options);
      const problems = [];
      const check = async (state) =>
        problems.push(
          ...(await page.evaluate((state) => {
            const found = [];
            if (document.documentElement.scrollWidth > innerWidth) found.push("scrolls sideways");
            for (const element of document.querySelectorAll("main.look-back *, main.gap-report *")) {
              const box = element.getBoundingClientRect();
              if (!box.width || element.closest(".sr-only, .qc-card")) continue;
              const label = `${element.className}: ${element.textContent.slice(0, 30)}`;
              const hasText = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.data.trim());
              if (hasText && parseFloat(getComputedStyle(element).fontSize) < 13) found.push(`small text, ${label}`);
              const isInText = element.matches("p a");
              if (element.matches("a, button, select") && !isInText && box.height < 43.5) found.push(`small target ${box.height}, ${label}`);
            }
            // The last line of the page is not under a bar that stays on screen.
            scrollTo(0, document.documentElement.scrollHeight);
            const last = document.querySelector("main.look-back .look-back-small, main.gap-report .gap-report-foot");
            const box = last.getBoundingClientRect();
            const top = document.elementFromPoint(box.left + box.width / 2, box.bottom - 2);
            if (top && !last.contains(top) && !top.contains(last)) found.push(`the last line is under ${top.className}`);
            scrollTo(0, 0);
            return found.map((problem) => `${state}: ${problem}`);
          }, state)),
        );
      for (const [name, search] of [["sample-2", ""], ["sample-2", "?q=11"], ["sample-2", "?show=blank&section=setup"], ["sample-corrected", "?q=11"], ["sample-ended", ""]]) {
        await page.goto(questions(name, search));
        await main(page).waitFor();
        await page.waitForTimeout(300);
        await check(`${name}${search}`);
      }
      await page.goto(report("sample-2"));
      await page.locator(".gap-report-sheet").waitFor();
      await check("report");
      assert.deepEqual(problems, []);
      await context.close();
    });
  }

  it("with reduced motion nothing animates", async () => {
    const { context, page } = await open("sample-2", "", { reducedMotion: "reduce" });
    const moving = () => page.evaluate(() => document.getAnimations().filter(({ effect }) => effect.target?.closest?.("main.look-back")).length);
    await next(page).click();
    assert.equal(await moving(), 0);
    await show(page, "All").click();
    assert.equal(await moving(), 0);
    await context.close();
  });

  it("has no serious accessibility problems in any state", async () => {
    const { context, page } = await signedIn();
    const scan = async (name) => {
      await page.addScriptTag({ path: AXE });
      const { violations } = await page.evaluate(() => window.axe.run({ include: ["main"] }));
      assert.deepEqual(violations.filter(({ impact }) => ["serious", "critical"].includes(impact)).map(({ id, nodes }) => `${name}: ${id} ${nodes[0].html.slice(0, 160)}`), []);
    };
    for (const name of SAMPLES) {
      for (const url of [questions(name), report(name)]) {
        await page.goto(url);
        await page.locator("main.look-back, main.gap-report").waitFor();
        await scan(url);
      }
    }
    await page.setViewportSize(PHONE.viewport);
    for (const search of ["", "?q=11"]) {
      await page.goto(questions("sample-2", search));
      await main(page).waitFor();
      await scan(`phone ${search}`);
    }
    await context.close();
  });
});
