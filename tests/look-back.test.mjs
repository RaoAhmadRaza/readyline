// Screen 27: which questions are listed, what a blank one says, what to do next, and that nothing leaks.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { arrivalShow, changeFilter, countsOf, emptyWords, filterRows, parseView, placeWords, SHOWS, viewQuery } = await import("@/components/look-back/logic");
const { reportView, whatNext } = await import("@/components/gap-report/logic");
const { sectionSlug } = await import("@/components/home-screen/logic");
const { resultView } = await import("@/components/mock-result/logic");
const { guideFor } = await import("@/components/guide/load");
const { getExamPage } = await import("@/data/exams/pages");
const { sampleMocks } = await import("@/mocks/home");
const { mockItems, SAMPLE } = await import("@/mocks/mock-exam/bank");
const { findResult } = await import("@/mocks/mock-exam/results");
const { failsAsSample, findReview, isClosed } = await import("@/mocks/mock-exam/review");
const { TOPIC_IDS } = await import("@/mocks/mock-exam/topics");
const orders = await import("@/mocks/checkout/orders");
const store = await import("@/mocks/mock-exam/store");

const B2C = getExamPage("b2c-commerce-developer");
const SALES = getExamPage("agentforce-sales-consultant");
const SECTIONS = B2C.sections.map((section) => ({ slug: sectionSlug(section), name: section.name }));
const learner = (id) => ({ id, email: `${id}@example.com`, plans: {} });
const ITEMS = mockItems();

async function review(name, account = learner("reader")) {
  const found = findReview(account, B2C, name);
  assert.equal(found?.isFinished, true, name);
  return found.load();
}
/** A finished mock with these answers changed after the sample was filled in. */
async function finished(id, answers = {}) {
  const attempt = store.newSample(id);
  store.saveChanges(attempt.id, Object.entries(answers).map(([n, selected]) => ({ n: Number(n), selected, at: Date.now() })));
  store.finishAttempt(attempt.id);
  return { attempt: store.getAttempt(attempt.id, id), review: await review(attempt.id, learner(id)) };
}
const numbers = (rows) => rows.map(({ n }) => n);
const { rows: ROWS } = await review("sample-2");

test("the sample learner: 47 right, 10 wrong, 3 blank, 5 flagged", () => {
  assert.deepEqual(countsOf(ROWS), { all: 60, wrong: 10, blank: 3, flagged: 5 });
  assert.equal(ROWS.filter(({ state }) => state === "right").length, 47);
  assert.deepEqual(numbers(filterRows(ROWS, { show: "wrong", section: null })), SAMPLE.wrong);
  assert.deepEqual(numbers(filterRows(ROWS, { show: "blank", section: null })), SAMPLE.blank);
  const flagged = numbers(filterRows(ROWS, { show: "flagged", section: null }));
  assert.deepEqual(flagged, SAMPLE.flagged);
  assert.deepEqual(flagged.filter((n) => SAMPLE.wrong.includes(n)), [14, 52], "a question can be in two filters");
});

test("the counts equal the rows, in every section", () => {
  for (const { slug } of SECTIONS) {
    for (const show of SHOWS) {
      const rows = filterRows(ROWS, { show, section: slug });
      assert.equal(countsOf(ROWS, slug)[show], rows.length);
      assert.ok(rows.every(({ section }) => section === slug));
    }
  }
  assert.equal(SECTIONS.reduce((sum, { slug }) => sum + countsOf(ROWS, slug).all, 0), 60);
});

test("what the page opens on", () => {
  const as = (states) => states.map((state, i) => ({ n: i + 1, state, isFlagged: false, section: "setup", text: "" }));
  assert.equal(arrivalShow(ROWS), "wrong");
  assert.equal(arrivalShow(as(["right", "blank"])), "blank");
  assert.equal(arrivalShow(as(["right", "right"])), "all");
});

test("the address: every value, unknown ones, and a question outside the filter", () => {
  const parse = (query) => parseView(query, ROWS, SECTIONS);
  assert.deepEqual(parse({}), { show: "wrong", section: null, q: null });
  assert.deepEqual(parse({ show: "flagged", section: "setup", q: null }), { show: "flagged", section: "setup", q: null });
  assert.deepEqual(parse({ show: "nope", section: "nope", q: "nope" }), { show: "wrong", section: null, q: null });
  assert.deepEqual(parse({ q: "11" }), { show: "wrong", section: null, q: 11 });
  for (const q of ["0", "61", "11.0", "011", ""]) assert.equal(parse({ q }).q, null, q);
  assert.deepEqual(parse({ q: "1" }), { show: "all", section: null, q: 1 }, "question 1 is right, so not in Wrong");
  assert.deepEqual(parse({ q: "11", section: "setup" }), { show: "all", section: null, q: 11 }, "another section");
  for (const show of SHOWS) {
    for (const section of [null, ...SECTIONS.map(({ slug }) => slug)]) {
      const [first] = filterRows(ROWS, { show, section });
      const view = { show, section, q: first?.n ?? null };
      assert.deepEqual(parse(Object.fromEntries(new URLSearchParams(viewQuery(view, ROWS)))), view, "there and back");
    }
  }
  assert.equal(viewQuery({ show: "wrong", section: null, q: null }, ROWS), "", "what it opens on anyway is left out");
});

test("a new filter keeps the open question when it has it", () => {
  const view = { show: "wrong", section: null, q: 14 };
  assert.deepEqual(changeFilter(view, { show: "flagged" }, ROWS), { show: "flagged", section: null, q: 14 });
  assert.deepEqual(changeFilter(view, { show: "blank" }, ROWS), { show: "blank", section: null, q: null });
});

test("the words around the list", () => {
  assert.equal(placeWords(1, 10, "wrong"), "2 of 10 wrong");
  assert.equal(placeWords(10, 60, "all"), "11 of 60");
  assert.equal(emptyWords("flagged"), "No flagged questions.");
  assert.equal(emptyWords("wrong", "Setup"), "No wrong questions in Setup.");
});

test("a wrong, a right and a blank question", async () => {
  const { question } = await review("sample-2");
  const letterOf = ({ question: { options }, result }) => String.fromCharCode(65 + options.findIndex(({ id }) => id === result.correctOptionIds[0]));

  const wrong = question(11);
  assert.equal(wrong.result.verdict, `Not quite. The right answer is ${letterOf(wrong)}.`);
  assert.equal(wrong.selected.length, 1);
  assert.deepEqual(wrong.practise, { label: "Practise this section", href: `/exams/${B2C.slug}/practice?section=data-management` });
  assert.deepEqual(wrong.result.guide, { title: "Data management using Business Manager", href: `/exams/${B2C.slug}/guide/data-management` });

  assert.deepEqual(question(4).practise, { label: "Practise this topic", href: `/exams/${B2C.slug}/practice?section=application-development&topic=controllers-and-routes` });
  assert.deepEqual(question(4).result.guide, { title: "Controllers and routes", href: `/exams/${B2C.slug}/guide/application-development#controllers-and-routes` });

  const right = question(1);
  assert.equal(right.result.verdict, "Correct.");
  assert.equal(right.practise, null);

  for (const n of SAMPLE.blank) {
    const blank = question(n);
    assert.equal(blank.result.verdict, `You left this blank. The right answer is ${letterOf(blank)}.`);
    assert.deepEqual([blank.isBlank, blank.result.dontKnow, blank.selected.length], [true, true, 0]);
    assert.ok(blank.practise);
    for (const { id } of blank.question.options) assert.ok(blank.result.reasons[id], "every option has its reason");
  }
});

test("half of a Choose 2 counts as blank, here and in the score", async () => {
  const pair = ITEMS.find(({ choose, n }) => choose === 2 && !SAMPLE.wrong.includes(n)).n;
  const { attempt, review: half } = await finished("half", { [pair]: ["o1"] });
  const { question, selected, isBlank, result } = half.question(pair);
  assert.equal(question.choose, 2);
  assert.deepEqual([selected, isBlank], [["o1"], true]);
  assert.match(result.verdict, /^You chose only 1 of 2, so this counts as blank\. The right answers are [A-F] and [A-F]\.$/);
  assert.equal(half.rows[pair - 1].state, "blank");
  assert.equal(half.rows.filter(({ state }) => state === "right").length, attempt.result.right);
  const { review: none } = await finished("none", { [pair]: [] });
  assert.match(none.question(pair).result.verdict, /^You left this blank\. The right answers are /);
});

test("every sample's marks are the result page's own, section by section", async () => {
  for (const name of ["sample-1", "sample-2", "sample-3", "sample-below", "sample-perfect", "sample-no-flags", "sample-ended", "sample-corrected"]) {
    const { rows, facts, lost } = await review(name);
    const shown = facts.mocks.at(-1);
    for (const section of B2C.sections) {
      const own = rows.filter((row) => row.section === sectionSlug(section));
      assert.deepEqual({ right: own.filter(({ state }) => state === "right").length, of: own.length }, shown.sections[section.name], `${name}, ${section.name}`);
    }
    assert.equal(lost.length, 60 - shown.right);
  }
  assert.deepEqual(countsOf((await review("sample-perfect")).rows), { all: 60, wrong: 0, blank: 0, flagged: 5 });
  assert.equal(countsOf((await review("sample-no-flags")).rows).flagged, 0);
});

test("corrected later, and access that has ended", async () => {
  const { question } = await review("sample-corrected");
  assert.deepEqual(question(11).corrected, { on: "20 January", isRescored: true });
  assert.equal(question(4).corrected, null);
  assert.equal((await review("sample-ended")).endedOn, "2028-01-04");
  assert.equal((await review("sample-2")).endedOn, null);
  assert.equal((await review("sample-2", { ...learner("p"), email: "paid-1@example.com" })).endedOn, null, "a paid learner within the year");
});

test("a finished mock closes when the learner's own access ends, and opens again with a new purchase", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-02-28T12:00:00Z") });
  const account = learner("expired");
  const buy = () => {
    const { order } = orders.startOrder(account, { exams: [B2C.slug], country: "AE", company: null, totalCents: 2520, isSample: false });
    orders.settleSample(account.id, order.id, "paid");
    t.mock.timers.tick(3000);
  };
  buy();
  const { attempt } = store.startMock(account.id, B2C.slug, 1, 1);
  store.finishAttempt(attempt.id);
  const endedOn = async (day) => {
    t.mock.timers.setTime(Date.parse(`${day}T12:00:00Z`));
    return (await review(attempt.id, account)).endedOn;
  };
  assert.equal(await endedOn("2027-03-01"), null, "paid");
  assert.equal(await endedOn("2028-02-28"), null, "the last day still counts");
  assert.equal(await endedOn("2028-02-29"), "2028-02-28", "the day after");
  assert.equal((await review(attempt.id, account)).rows.length, 60, "the counts stay");
  buy();
  assert.equal(await endedOn("2028-03-01"), null, "bought again");
});

test("the mock's own questions close by the same rule, but never while it is running", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-02-28T12:00:00Z") });
  const account = learner("closed");
  const buy = () => {
    const { order } = orders.startOrder(account, { exams: [B2C.slug], country: "AE", company: null, totalCents: 2520, isSample: false });
    orders.settleSample(account.id, order.id, "paid");
    t.mock.timers.tick(3000);
  };
  const closedOn = (day, id) => {
    t.mock.timers.setTime(Date.parse(`${day}T12:00:00Z`));
    return isClosed(account, store.getAttempt(id, account.id));
  };
  buy();
  const first = store.startMock(account.id, B2C.slug, 1, 1).attempt.id;
  store.finishAttempt(first);
  assert.equal(closedOn("2028-02-28", first), false, "the last day still counts");
  const second = store.startMock(account.id, B2C.slug, 2, 2).attempt.id;
  assert.equal(closedOn("2028-02-29", first), true, "the day after");
  assert.equal(closedOn("2028-02-29", second), false, "still running");
  store.finishAttempt(second);
  assert.equal(closedOn("2028-02-29", second), true, "finished after access ended");
  buy();
  assert.equal(closedOn("2028-03-01", first), false, "bought again");
});

test("every topic exists in the guide, in the question's own section", () => {
  for (const [slug, topics] of Object.entries(TOPIC_IDS)) {
    const guide = guideFor(slug).sections;
    for (const [n, id] of Object.entries(topics)) {
      const { section } = mockItems(slug)[n - 1];
      assert.ok(guide.find(({ title }) => title === section).topics.some((topic) => topic.id === id), `question ${n}: ${id}`);
    }
  }
});

test("what to do next", async () => {
  const { facts, lost } = await review("sample-2");
  const { next } = reportView(facts, lost);
  assert.deepEqual(next.map(({ title, section, practice }) => [title, section, practice]), [
    ["Code versions", "Setup", "11 practice questions"],
    ["Controllers and routes", "Application development", "12 practice questions"],
    ["ISML templates", "Application development", "12 practice questions"],
  ]);
  assert.equal(next[0].href, `/exams/${B2C.slug}/guide/setup#code-versions`);

  const mark = (section, id, place) => ({ section, topic: id ? { id, title: id, place } : null });
  const names = (marks, under = []) => whatNext(marks, new Set(under)).map(({ section, topic }) => topic?.id ?? section);
  assert.deepEqual(names([mark("A", "late", 5), mark("A", "early", 1)]), ["early", "late"], "a tie follows the guide");
  assert.deepEqual(names([mark("A", "one", 1), mark("A", "two", 2), mark("A", "two", 2)]), ["two", "one"], "most marks first");
  assert.deepEqual(names([mark("A", "two", 1), mark("A", "two", 1), mark("B", "weak", 9)], ["B"]), ["weak", "two"], "a section under 60% first");
  assert.deepEqual(names([mark("A", "one", 1), mark("B"), mark("C"), mark("C")]), ["one", "C", "B"], "sections fill the rest");
  assert.deepEqual(names([]), []);
  const perfect = await review("sample-perfect");
  assert.deepEqual(reportView(perfect.facts, perfect.lost).next, []);
});

test("the report says what the result page says, with a date that stays true", async () => {
  for (const name of ["sample-1", "sample-2", "sample-3", "sample-old", "sample-earlier"]) {
    const { facts, lost } = await review(name);
    const [report, result] = [reportView(facts, lost), resultView(facts)];
    assert.equal(report.title, result.title.join(" "));
    assert.equal(report.score, `${result.score.right} of 60. ${result.score.words}`);
    assert.deepEqual(report.sections.map(({ name }) => name), result.sections.map(({ name }) => name));
    assert.deepEqual(report.rules.slice(0, 3), result.rules.slice(0, 3));
    assert.equal(report.rules[3].status, result.rules[3].status);
  }
  const { facts, lost } = await review("sample-2");
  const report = reportView(facts, lost);
  assert.equal(report.label, "Gap report · B2C Commerce Developer · Mock 2 · 16 January 2027");
  assert.equal(report.title, "Not yet. Setup is under 60%.");
  assert.equal(report.score, "47 of 60. 8 above the pass mark, 2 above the ready line.");
  assert.deepEqual(report.sections.map(({ name, score, pct, isUnder, lost }) => [name, score, pct, isUnder, lost]), [
    ["Setup", "4 of 7", 57, true, "3 marks lost"],
    ["Application development", "26 of 32", 81, false, "6 marks lost"],
    ["Data management using Business Manager", "11 of 14", 79, false, "3 marks lost"],
    ["Work with a B2C site", "6 of 7", 86, false, "1 mark lost"],
  ]);
  assert.deepEqual(report.rules.map(({ proof }) => proof), ["46, then 47", "0 repeated", "Setup 8 of 14, 57%, needs 9", "16 January"]);
  for (const today of ["2027-01-16", "2027-01-17", "2027-01-29"]) {
    assert.equal(reportView({ ...facts, today }, lost).rules[3].proof, "16 January", today);
  }
});

test("another exam's report has nothing from B2C", () => {
  const sections = Object.fromEntries(SALES.sections.map(({ name, approx }) => [name, { right: approx - 1, of: approx }]));
  const right = 60 - SALES.sections.length;
  const mock = { n: 1, date: "2027-01-10", right, repeated: 0, sections };
  const facts = { exam: SALES, mocks: [mock], attempt: "x", total: 60, today: "2027-01-10", examDate: null, mocksLeft: 2, newerUrl: null };
  const report = JSON.stringify(reportView(facts, SALES.sections.map(({ name }) => ({ section: name, topic: null }))));
  assert.doesNotMatch(report, /B2C|Setup|cartridge|ISML/i);
  assert.match(report, /Agentforce/);
});

// ---------- Nothing leaks

/** Everything that would give a question away. */
const secrets = ITEMS.flatMap(({ ref, text, options }) => [ref, text, ...options.flatMap((option) => [option.reason])]);

test("the gap report's data holds no question, for any sample", async () => {
  for (const name of ["sample-1", "sample-2", "sample-3", "sample-corrected"]) {
    const { facts, lost } = await review(name);
    const sent = JSON.stringify(reportView(facts, lost));
    for (const secret of secrets) assert.ok(!sent.includes(secret), secret);
  }
});

test("the rows hold the questions and no answer", () => {
  assert.deepEqual([...new Set(ROWS.flatMap(Object.keys))].toSorted(), ["isFlagged", "n", "section", "state", "text"]);
  const sent = JSON.stringify(ROWS);
  for (const { options } of ITEMS) for (const { reason } of options) assert.ok(!sent.includes(reason), reason);
});

test("nothing before the mock is finished, and nothing of someone else's", () => {
  const running = store.newSample("running");
  assert.deepEqual(findReview(learner("running"), B2C, running.id), { isFinished: false, mockUrl: `/exams/${B2C.slug}/mocks/${running.id}` });
  const over = store.newSample("over", { secondsLeft: -5 });
  assert.equal(findReview(learner("over"), B2C, over.id).isFinished, false, "time's up, not yet sent");
  store.finishAttempt(running.id);
  assert.equal(findReview(learner("running"), B2C, running.id).isFinished, true);
  assert.equal(findReview(learner("other"), B2C, running.id), null);
  assert.equal(findReview(learner("running"), SALES, running.id), null);
  assert.equal(findReview(learner("running"), B2C, "sample-9"), null);
});

test("the samples exist on a development server only", () => {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    for (const name of ["sample", "sample-2", "sample-perfect", "sample-no-flags", "sample-ended", "sample-corrected", "sample-failed"]) {
      assert.equal(findReview(learner("live"), B2C, name), null, name);
      assert.equal(findResult(learner("live"), B2C, name), null, name);
    }
  } finally {
    process.env.NODE_ENV = before;
  }
});

test("sample-failed refuses a question twice, and only there", () => {
  const account = learner("failing");
  assert.deepEqual([1, 2, 3].map(() => failsAsSample(account, "sample-failed", 11)), [true, true, false]);
  assert.equal(failsAsSample(account, "sample-2", 11), false);
});

test("the sample mocks are still the ones of home", () => {
  assert.deepEqual(sampleMocks(B2C).map(({ right }) => right), [46, 47, 50]);
});

test("the pages use no name of another screen", () => {
  for (const [file, prefix] of [["look-back/look-back", "look-back"], ["gap-report/gap-report", "gap-report"]]) {
    const css = readFileSync(new URL(`../src/components/${file}.css`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const names = [...css.matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name);
    const shared = ["qc-card", "offline"];
    assert.deepEqual(names.filter((name) => !name.startsWith(prefix) && !shared.includes(name)), []);
  }
});
