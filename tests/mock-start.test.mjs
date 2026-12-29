// Screen 24: which card comes first, the dates, the refund line, starting exactly one mock, and that nothing leaks.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { datesFor, endsRefund, listView, longDate, pillText } = await import("@/components/mock-start/logic");
const { EXAMPLE_MOCK, EXAMPLE_PICK, EXAMPLE_SQUARES, exampleResult } = await import("@/components/mock-start/exampleData");
const { resultView, ruleTexts } = await import("@/components/mock-result/logic");
const { REFUNDS } = await import("@/config/refunds");
const { QUESTION_BANK } = await import("@/config/questionBank");
const { examPages, getExamPage } = await import("@/data/exams/pages");
const { answerKeys } = await import("@/mocks/answers");
const { sampleMocks } = await import("@/mocks/home");
const { mockItems } = await import("@/mocks/mock-exam/bank");
const { mockHistory } = await import("@/mocks/mock-exam/history");
const { accessOf, getMockList } = await import("@/mocks/mock-exam/list");
const { findResult } = await import("@/mocks/mock-exam/results");
const store = await import("@/mocks/mock-exam/store");

const B2C = getExamPage("b2c-commerce-developer");
const SALES = getExamPage("agentforce-sales-consultant");
const ROOT = new URL("../", import.meta.url);
const PATH = `/exams/${B2C.slug}`;
const DATES = ["2027-01-10", "2027-01-16", "2027-01-17"];
const row = (n, right, date) => ({ attempt: `a${n}`, n, right, date });
const FIRST = row(1, 46, "2027-01-10");

const input = (rest = {}) => ({
  exam: { slug: B2C.slug, name: B2C.shortName, readyScore: B2C.readyScore },
  today: "2027-01-14",
  examDate: "2027-01-24",
  access: { paidOn: "2027-01-04" },
  finished: [FIRST],
  open: null,
  started: 1,
  plannedDates: DATES,
  lengthSeconds: 105 * 60,
  ...rest,
});
const open = (rest = {}) => ({ attempt: "x1", exam: { slug: B2C.slug, name: B2C.shortName }, n: 2, secondsLeft: 2892, asOf: 1, ...rest });
const cardOf = (rest) => listView(input(rest)).card;
const paid = (id) => ({ id, email: `paid-${id}@example.com`, plans: {} });
const free = (id) => ({ id, email: `${id}@example.com`, plans: {} });

function asProduction(run) {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    return run();
  } finally {
    if (before === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
}

// ---------------------------------------------------------------- The first card

test("the sample learner's page is the approved one", async () => {
  const view = listView(await getMockList(paid("page"), B2C));
  assert.equal(view.card.kind, "next");
  assert.deepEqual([view.card.n, view.card.planned, view.card.notice], [2, "Planned for Saturday 16 January", null]);
  assert.deepEqual(view.card.clock, { shown: "105:00", questions: "60 questions", spoken: "60 questions, 105 minutes" });
  assert.deepEqual(view.finished, [{ n: 1, date: "Sunday 10 January", right: 46, total: 60, pill: "Above the ready line", href: `${PATH}/mocks/sample-1/result` }]);
  assert.deepEqual(view.later, ["Mock 3 · planned for Sunday 17 January"]);
  assert.deepEqual(view.rules, ["Two mocks in a row at 45 or more", "Both made of unseen questions", "No section under 60% over both mocks", "Latest mock under 14 days old"]);
});

test("the first card that fits wins: open, no access, none left, next", () => {
  const all = { open: open(), access: null, started: 3 };
  assert.equal(cardOf(all).kind, "running");
  assert.equal(cardOf({ ...all, open: open({ secondsLeft: 0 }) }).kind, "timeUp");
  assert.equal(cardOf({ ...all, open: null }).kind, "free");
  assert.equal(cardOf({ started: 3 }).kind, "none");
  assert.equal(cardOf({}).kind, "next");
});

test("an open mock leads back to itself, also from another exam's page and when its time is up", () => {
  const running = cardOf({ open: open(), started: 2 });
  assert.deepEqual([running.title, running.href], ["Mock 2 is running.", `${PATH}/mocks/x1`]);
  const other = cardOf({ open: open({ exam: { slug: SALES.slug, name: SALES.shortName } }) });
  assert.deepEqual([other.title, other.href], [`${SALES.shortName} mock 2 is running.`, `/exams/${SALES.slug}/mocks/x1`]);
  const over = cardOf({ open: open({ secondsLeft: 0 }), started: 2 });
  assert.deepEqual([over.title, over.note, over.href], ["Time's up for mock 2.", "Your answers are kept.", `${PATH}/mocks/x1`]);
});

test("next, finished and later for every number of mocks", () => {
  const mocks = [FIRST, row(2, 47, "2027-01-16"), row(3, 50, "2027-01-17")];
  const seen = [0, 1, 2, 3].map((started) => {
    const { card, finished, later } = listView(input({ today: "2027-01-20", started, finished: mocks.slice(0, started), plannedDates: [] }));
    return [card.kind === "next" ? card.n : card.kind, finished.map(({ n }) => n), later];
  });
  assert.deepEqual(seen, [
    [1, [], ["Mock 2 · no date yet", "Mock 3 · no date yet"]],
    [2, [1], ["Mock 3 · no date yet"]],
    [3, [2, 1], []],
    ["none", [3, 2, 1], []],
  ]);
  assert.deepEqual(listView(input({ open: open(), started: 2 })).later, ["Mock 3 · planned for Sunday 17 January"]);
  assert.deepEqual(listView(input({ access: null })).later, [], "a free account has none planned");
  assert.equal(cardOf({ started: 3 }).title, "You've used all 3 mocks.");
});

// ---------------------------------------------------------------- Dates and scores

test("planned dates go to the mocks that are left, whatever the plan calls them", () => {
  const on = (today, count, dates = DATES) => datesFor(dates, today, count);
  assert.deepEqual(on("2027-01-14", 2), ["2027-01-16", "2027-01-17"]);
  assert.deepEqual(on("2027-01-14", 1), ["2027-01-17"], "mock 2 was taken early: mock 3 keeps its date");
  assert.deepEqual(on("2027-01-14", 2, ["2027-01-17"]), ["2027-01-17", null]);
  assert.deepEqual(on("2027-01-14", 2, []), [null, null]);
  assert.deepEqual(on("2027-01-14", 0), []);
  assert.equal(cardOf({ today: "2027-01-16" }).planned, "Planned for today");
  assert.equal(cardOf({ plannedDates: [] }).planned, null);
});

test("a date names its day, and its year only when it isn't this one", () => {
  assert.equal(longDate("2027-01-16", "2027-01-14"), "Saturday 16 January");
  assert.equal(longDate("2027-01-02", "2026-12-29"), "Saturday 2 January 2027");
});

test("above, on and below the ready line of each exam", () => {
  const pills = ["Below the ready line", "On the ready line", "Above the ready line"];
  assert.deepEqual([44, 45, 46].map((right) => pillText(right, B2C.readyScore)), pills);
  assert.deepEqual([49, 50, 51].map((right) => pillText(right, SALES.readyScore)), pills);
});

// ---------------------------------------------------------------- The dialog and the notices

test("the dialog says what happens", () => {
  const { dialog } = cardOf({});
  assert.deepEqual(dialog, {
    title: "Ready to start mock 2?",
    points: [
      "105 minutes. The clock keeps running if you close the page.",
      "No answers or explanations until you finish.",
      "You can flag questions and come back.",
      "Lost connection? Your answers are kept on this device and sent when you're back.",
    ],
    refund: "This is your second mock. Once you start the clock, a refund isn't possible.",
  });
  const slower = cardOf({ lengthSeconds: 105 * 60 * 1.25 });
  assert.equal(slower.clock.shown, "131:15");
  assert.equal(slower.clock.spoken, "60 questions, 131 minutes 15 seconds");
  assert.match(slower.dialog.points[0], /^131:15 with your extra time\. The clock/);
});

test("the refund line shows only when this start ends the refund", () => {
  const access = { paidOn: "2027-01-04" };
  const on = (started, today = "2027-01-14") => endsRefund({ access, today, started });
  assert.deepEqual([0, 1, 2].map((started) => on(started)), [false, true, false]);
  assert.deepEqual(["2027-01-18", "2027-01-19"].map((today) => on(1, today)), [true, false], "day 14 and day 15");
  assert.equal(endsRefund({ access: null, today: "2027-01-14", started: 1 }), false);
  assert.equal(REFUNDS.mockLimit, 2, "the refund page and this sentence both say the second mock");
});

test("one calm notice at most: the exam tomorrow, or a mock finished today", () => {
  const today = "2027-01-23";
  const close = "You took mock 1 today. A gap of a day or more gives a fairer result.";
  const tomorrow = "Your exam is tomorrow. Rest is worth more than a mock tonight.";
  const finished = [row(1, 46, today)];
  assert.equal(cardOf({ today, finished, examDate: null }).notice, close);
  assert.equal(cardOf({ today, finished }).notice, tomorrow, "the exam comes first");
  assert.equal(cardOf({ today, finished: [row(1, 46, "2027-01-22")], examDate: null }).notice, null, "yesterday is fine");
  assert.deepEqual(["2027-01-23", "2027-01-25"].map((examDate) => cardOf({ today, examDate }).notice), [null, null], "on the day, and two days before");
});

// ---------------------------------------------------------------- Starting

test("starting twice gives one mock, new and with its whole time", () => {
  const first = store.startMock("start-a", B2C.slug, 2, 2);
  const second = store.startMock("start-a", B2C.slug, 2, 2);
  assert.deepEqual([first.isNew, second.isNew], [true, false]);
  assert.equal(second.attempt.id, first.attempt.id);
  assert.equal(store.attemptsOf("start-a").length, 1);
  const { current, answers, flags, startedAt, endsAt, served } = first.attempt;
  assert.deepEqual([current, answers, flags, endsAt - startedAt, served.length], [1, {}, {}, 105 * 60_000, 60]);
  const slower = store.startMock("start-b", B2C.slug, 1, 1, 25).attempt;
  assert.equal(slower.endsAt - slower.startedAt, (131 * 60 + 15) * 1000);
});

test("only the next mock starts, and none while another is open", () => {
  const refused = { refused: "changed" };
  assert.deepEqual(store.startMock("start-c", B2C.slug, 1, 2), refused, "used");
  assert.deepEqual(store.startMock("start-c", B2C.slug, 3, 2), refused, "too early");
  assert.deepEqual(store.startMock("start-c", B2C.slug, QUESTION_BANK.mocks + 1, QUESTION_BANK.mocks + 1), refused, "above the last");
  const { attempt } = store.startMock("start-c", B2C.slug, 2, 2);
  assert.deepEqual(store.startMock("start-c", B2C.slug, 3, 3), refused);
  assert.deepEqual(store.startMock("start-c", SALES.slug, 1, 1), refused, "not for another exam either");
  store.finishAttempt(attempt.id);
  assert.deepEqual(store.startMock("start-c", B2C.slug, 2, 3), refused, "finished: no second try");
  assert.equal(store.startMock("start-c", B2C.slug, 3, 3).isNew, true);
});

test("the development sample is this account's only mock 2", () => {
  store.startMock("start-d", B2C.slug, 2, 2);
  const { id, startedAt, endsAt } = store.newSample("start-d");
  assert.deepEqual(store.attemptsOf("start-d").map((attempt) => attempt.id), [id]);
  assert.equal(endsAt - startedAt, 105 * 60_000);
});

// ---------------------------------------------------------------- One history for both screens

test("the list and the result agree about the same mocks", async () => {
  const account = paid("agree");
  const started = store.startMock(account.id, B2C.slug, 2, mockHistory(account, B2C).started + 1);
  assert.equal(listView(await getMockList(account, B2C)).card.kind, "running");
  store.finishAttempt(started.attempt.id);

  const view = listView(await getMockList(account, B2C));
  assert.deepEqual([view.card.n, view.card.notice], [3, "You took mock 2 today. A gap of a day or more gives a fairer result."]);
  assert.deepEqual(view.finished.map(({ n, date }) => [n, date]), [[2, "Thursday 14 January"], [1, "Sunday 10 January"]]);
  assert.equal(view.card.planned, "Planned for Sunday 17 January");

  const result = await findResult(account, B2C, started.attempt.id).load();
  assert.deepEqual([result.today, result.mocks.map(({ n, right }) => [n, right]), result.mocksLeft, result.newerUrl], ["2027-01-14", [[1, 46], [2, 0]], 1, null]);
  const older = await findResult(account, B2C, "sample-1").load();
  assert.equal(older.newerUrl, view.finished[0].href);
  assert.deepEqual(resultView(older).notes[0], "You've finished a newer mock.");
});

test("the day is the learner's: 23:30 in Karachi is still today", () => {
  const account = { ...free("karachi"), plans: { [B2C.slug]: { inputs: { timeZone: "Asia/Karachi", noDate: true } } } };
  const { id } = store.newSample(account.id);
  store.finishAttempt(id);
  store.getAttempt(id, account.id).finishedAt = Date.parse("2027-01-16T18:30:00Z");
  assert.equal(mockHistory(account, B2C).finished.at(-1).date, "2027-01-16");
});

test("nobody sees another learner's mocks", async () => {
  store.newSample(paid("mine").id);
  const { finished, open: running } = await getMockList(paid("not-mine"), B2C);
  assert.deepEqual([finished.map(({ attempt }) => attempt), running], [["sample-1"], null]);
});

// ---------------------------------------------------------------- Access, samples, and what must never leave

test("only the sample learner has access, and nobody in production", () => {
  assert.deepEqual(accessOf(paid("a"), B2C.slug), { paidOn: "2027-01-04" });
  assert.deepEqual([accessOf(free("a"), B2C.slug), accessOf(paid("a"), SALES.slug)], [null, null]);
  asProduction(() => assert.equal(accessOf(paid("a"), B2C.slug), null));
});

test("every named sample shows its state, and none exists in production", async () => {
  const shown = async (name) => listView(await getMockList(free("samples"), B2C, name));
  const cards = {};
  for (const name of ["first", "close", "tomorrow", "running", "time-up", "free", "ended", "used", "below", "on-line", "no-refund", "no-plan"]) cards[name] = await shown(name);
  assert.deepEqual(Object.entries(cards).map(([name, { card, finished }]) => [name, card.kind, finished.length]), [
    ["first", "next", 0], ["close", "next", 1], ["tomorrow", "next", 2], ["running", "running", 1], ["time-up", "timeUp", 1], ["free", "free", 0],
    ["ended", "free", 1], ["used", "none", 3], ["below", "next", 1], ["on-line", "next", 1], ["no-refund", "next", 1], ["no-plan", "next", 1],
  ]);
  assert.deepEqual([cards.first.card.planned, cards.first.card.dialog.refund], ["Planned for today", null]);
  assert.match(cards.close.card.notice, /^You took mock 1 today/);
  assert.match(cards.tomorrow.card.notice, /^Your exam is tomorrow/);
  assert.deepEqual([cards.below, cards["on-line"]].map(({ finished }) => finished[0].pill), ["Below the ready line", "On the ready line"]);
  assert.equal(cards["no-refund"].card.dialog.refund, null);
  assert.deepEqual([cards["no-plan"].card.planned, cards["no-plan"].later], [null, ["Mock 3 · no date yet"]]);
  await assert.rejects(getMockList(free("fails"), B2C, "failed"));
  assert.equal((await getMockList(free("fails"), B2C, "failed")).started, 1, "it fails once");
  const real = await asProduction(() => getMockList(free("samples"), B2C, "used"));
  assert.deepEqual([real.finished, real.access], [[], null]);
});

test("no question, option, reason or code leaves with the list", async () => {
  const account = paid("leaks");
  store.finishAttempt(store.startMock(account.id, B2C.slug, 2, 2).attempt.id);
  store.startMock(account.id, B2C.slug, 3, 3);
  const sent = JSON.stringify([await getMockList(account, B2C), listView(await getMockList(account, B2C))]);
  for (const { text, ref, options } of mockItems()) for (const secret of [text, ref, ...options.map(({ reason }) => reason)]) assert.ok(!sent.includes(secret), secret);
  assert.doesNotMatch(sent, /served|answers|flags|accountId/);
});

test("the page's own code never loads the questions or writes the rules again", () => {
  const folder = new URL("src/components/mock-start/", ROOT);
  for (const file of readdirSync(folder).filter((name) => /\.tsx?$/.test(name))) {
    const code = readFileSync(new URL(file, folder), "utf8");
    assert.doesNotMatch(code, /from "@\/mocks/, file);
    for (const text of Object.values(ruleTexts(45))) assert.ok(!code.includes(text), `${file}: ${text}`);
  }
});

// ---------------------------------------------------------------- The free account's example

test("the example is right, matches the result page, and doesn't answer Question 1", () => {
  const { blank, flagged } = EXAMPLE_MOCK;
  assert.deepEqual([EXAMPLE_SQUARES.length - blank.length, flagged.length, blank.length], [57, 5, 3]);
  const shown = (exam) => {
    const { title, right, words } = exampleResult(exam);
    return [title.join(" "), right, words];
  };
  const words = "8 above the pass mark, 2 above the ready line.";
  assert.deepEqual(shown(B2C), ["Not yet. Setup is under 60%.", 47, words]);
  assert.deepEqual(shown(SALES), ["Not yet. Predictive and generative AI is under 60%.", 52, words]);
  assert.equal(exampleResult(B2C).right, sampleMocks(B2C)[1].right);
  for (const exam of examPages) {
    exampleResult(exam); // every exam has numbers
    const { id, draft, options } = exam.question1;
    // A draft has no answer key yet. Once it has one, this checks it.
    if (draft && !answerKeys[id]) continue;
    assert.ok(!answerKeys[id].key.correctOptionIds.includes(options[EXAMPLE_PICK].id), exam.slug);
  }
});
