// Screen 18, choose practice: what it shows, what it lets the learner choose, and the set it starts.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { bankSize, blockedReason, initialChoice, sectionRows, seenNote, setLength, startLabel } = await import("@/components/practice-start/logic");
const { getExamPage } = await import("@/data/exams/pages");
const { SAMPLE_EMAIL } = await import("@/mocks/home");
const { startFacts, startSet } = await import("@/mocks/practice/start");
const store = await import("@/mocks/practice/store");
const { startReviews } = await import("@/mocks/reviews/page");

const B2C = getExamPage("b2c-commerce-developer");
let count = 0;
const learner = (email) => ({ id: `start-${++count}`, email: email ?? `start-${count}@example.com`, checks: {}, plans: {} });
const ahmed = () => learner(SAMPLE_EMAIL);
const row = (facts, slug) => facts.rows.find((candidate) => candidate.slug === slug);
const setOf = (account, { url }) => store.getSet(url.split("/").at(-1), account.id);
const start = (account, choice = {}) => startSet(account, { exam: B2C.slug, section: "setup", size: 10, mode: "practice", ...choice });
const answer = (set, n) => store.answer(set, { n, selected: set.items[n - 1].key.correctOptionIds, dontKnow: false });

// ---------------------------------------------------------------- The screen's file

test("after mock 1: most marks at risk first, Setup weak, 9 new of 22, six reviews first", () => {
  const facts = startFacts(ahmed(), B2C);
  assert.deepEqual(
    facts.rows.map(({ name, strength }) => [name, strength.pct, strength.isWeak]),
    [
      ["Application development", 81, false],
      ["Data management using Business Manager", 71, false],
      ["Setup", 57, true],
      ["Work with a B2C site", 86, false],
    ],
  );
  const setup = row(facts, "setup");
  assert.deepEqual([setup.weight, setup.unseen, setup.total, setup.strength.isEarly], [11, 9, 22, true]);
  assert.equal(row(facts, "data-management").strength.isEarly, false, "14 answers are enough for a percentage");
  assert.deepEqual(setup.topics.map(({ id }) => id), ["cartridge-paths", "code-versions"], "the guide's topics, unwritten ones left out");
  assert.deepEqual(facts.reviews, { count: 6, minutes: 9 });
  assert.deepEqual([facts.freeLeft, facts.unfinished, facts.hasQuestions], [null, null, true]);
});

test("the sample states: no answers, free, limit reached, whole section seen, unfinished set", () => {
  const fresh = startFacts(ahmed(), B2C, "new");
  assert.ok(fresh.rows.every(({ strength, unseen, total }) => strength === null && unseen === total));
  assert.deepEqual(fresh.rows.map(({ weight }) => weight), [53, 24, 12, 11], "nothing measured: the exam's weights");
  assert.equal(fresh.reviews, null);
  assert.equal(startFacts(ahmed(), B2C, "free").freeLeft, 4);
  assert.equal(startFacts(ahmed(), B2C, "limit").freeLeft, 0);
  assert.equal(row(startFacts(ahmed(), B2C, "seen"), "setup").unseen, 0);

  const account = ahmed();
  const { unfinished } = startFacts(account, B2C, "continue");
  assert.deepEqual([unfinished.name, unfinished.at, unfinished.total], ["Setup", 7, 20]);
  assert.deepEqual(unfinished.again, { section: "setup", topic: null, size: 20, mode: "practice" });
  assert.equal(row(startFacts(account, B2C), "setup").unseen, 9, "the sample's set isn't counted twice");
  assert.equal(startFacts(account, B2C, "continue").unfinished.id, unfinished.id, "one, however often it is opened");

  assert.equal(startFacts(learner(), B2C, "limit").freeLeft, 10, "samples are for the sample learner only");
});

// ---------------------------------------------------------------- Choosing

const rows = startFacts(ahmed(), B2C).rows;

test("a size the section or the free day can't hold can't be chosen, and says why", () => {
  assert.equal(bankSize(11), 22);
  assert.equal(blockedReason(20, 22, null), null, "home's 20 Setup questions stay possible with 9 new");
  assert.equal(blockedReason(30, 22, null), "This section has 22 questions.");
  assert.equal(blockedReason(10, 22, 4), null, "the smallest holds what is left");
  assert.equal(blockedReason(20, 22, 4), "Only 4 free questions left today.");
  assert.equal(blockedReason(20, 200, 10), "A free account gets 10 new questions a day.");
  assert.equal(setLength(10, 4), 4);
  assert.equal(seenNote(10, 9), "Only 9 new questions left. The rest will be ones you've seen.");
  assert.equal(seenNote(10, 1), "Only 1 new question left. The rest will be ones you've seen.");
  assert.equal(seenNote(10, 10), null);
  assert.equal(seenNote(10, 0), null, "the section itself says all are seen");
});

test("the start button repeats the choice", () => {
  const choice = { section: "setup", topic: null, size: 10, mode: "practice" };
  assert.equal(startLabel(choice, rows, null), "Start 10 Setup questions");
  assert.equal(startLabel({ ...choice, section: "all", size: 30 }, rows, null), "Start 30 mixed questions");
  assert.equal(startLabel({ ...choice, topic: "cartridge-paths" }, rows, null), "Start 10 Cartridge paths questions");
  assert.equal(startLabel(choice, rows, 1), "Start 1 Setup question");
});

test("the address chooses the row; the rest is remembered; what doesn't fit is dropped", () => {
  const saved = { section: "setup", topic: "code-versions", size: 20, mode: "exam" };
  assert.deepEqual(initialChoice(rows, null, {}, null), { section: "all", topic: null, size: 10, mode: "practice" });
  assert.deepEqual(initialChoice(rows, null, {}, saved), saved);
  assert.deepEqual(initialChoice(rows, null, { section: "data-management" }, saved), { section: "data-management", topic: null, size: 20, mode: "exam" });
  assert.deepEqual(initialChoice(rows, null, { section: "setup" }, saved).topic, null, "the guide asked for the section, not last time's topic");
  assert.deepEqual(initialChoice(rows, null, { topic: "cartridge-paths" }, null), { section: "setup", topic: "cartridge-paths", size: 10, mode: "practice" });
  assert.equal(initialChoice(rows, null, { section: "nope", size: "7" }, "junk").section, "all");
  assert.equal(initialChoice(rows, null, { section: "setup", size: "30" }, null).size, 10, "22 questions can't make 30");
  assert.equal(initialChoice(rows, 4, {}, saved).size, 10);
  assert.deepEqual(["5", "15", "25"].map((size) => initialChoice(rows, null, { section: "application-development", size }, null).size), [10, 20, 30], "a set that holds the plan's task");
});

test("with no mock, the free check orders the rows", () => {
  const check = [{ section: "Setup", atRisk: 3.5 }];
  const ordered = sectionRows({ sections: B2C.sections, mocks: [], practice: {}, check, seen: {}, topics: {} });
  assert.equal(ordered[0].name, "Setup");
  assert.equal(ordered[0].strength, null);
});

// ---------------------------------------------------------------- Starting

test("start makes a set of the choice, and it shows as unfinished until it is done", () => {
  const account = ahmed();
  const started = start(account, { size: 20, mode: "exam" });
  assert.match(started.url, /^\/exams\/b2c-commerce-developer\/practice\/set-[\w-]+$/);
  const set = setOf(account, started);
  assert.deepEqual([set.name, set.style, set.isMixed, set.items.length, set.current], ["Setup", "exam", false, 20, 1]);
  assert.equal(startFacts(account, B2C).unfinished.id, set.id);
  set.isFinished = true;
  assert.equal(startFacts(account, B2C).unfinished, null);

  const mixed = setOf(account, start(account, { section: "all" }));
  assert.deepEqual([mixed.name, mixed.isMixed], ["All sections", true]);
});

test("an unfinished set of mistakes starts mistakes again, of the same section; with none left, nothing is offered", () => {
  const account = ahmed();
  const again = () => startFacts(account, B2C).unfinished.again;
  startReviews(account, B2C, { from: "mistakes" });
  assert.equal(startFacts(account, B2C).unfinished.name, "Your mistakes");
  assert.deepEqual(again(), { from: "mistakes" });
  startReviews(account, B2C, { from: "mistakes", section: "setup" });
  assert.deepEqual(again(), { from: "mistakes", section: "setup" });
  start(account);
  assert.deepEqual(again(), { section: "setup", topic: null, size: 10, mode: "practice" }, "an ordinary set stays ordinary");
});

test("an unfinished set of mistakes that are all cleared since offers no new one", (t) => {
  const DAY_MS = 86_400_000;
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-02-01T12:00:00Z") });
  const account = learner();
  const set = setOf(account, start(account));
  store.answer(set, { n: 1, selected: [], dontKnow: true });
  for (let n = 2; n <= 10; n += 1) answer(set, n);
  store.finishSet(set);
  const mistakes = setOf(account, { url: startReviews(account, B2C, { from: "mistakes" }) });
  assert.deepEqual(startFacts(account, B2C).unfinished.again, { from: "mistakes" });
  for (const days of [1, 3, 7]) {
    t.mock.timers.tick(days * DAY_MS);
    const review = setOf(account, { url: startReviews(account, B2C, { from: "due" }) });
    answer(review, 1);
    store.finishSet(review);
  }
  const { unfinished } = startFacts(account, B2C);
  assert.deepEqual([unfinished.id, unfinished.again], [mistakes.id, null], "Continue stays");
});

test("a free account: answers come off the day's 10, a set is cut to what is left, then none starts", () => {
  const account = learner();
  const set = setOf(account, start(account, { size: 30 }));
  assert.equal(set.items.length, 10, "the limit holds whatever the page offered");
  for (let n = 1; n <= 6; n += 1) answer(set, n);
  assert.equal(startFacts(account, B2C).freeLeft, 4);
  assert.equal(row(startFacts(account, B2C), "setup").unseen, 16);
  assert.equal(setOf(account, start(account)).items.length, 4);
  for (let n = 7; n <= 10; n += 1) answer(set, n);
  assert.equal(startFacts(account, B2C).freeLeft, 0);
  assert.deepEqual(start(account), { refused: "limit" });
});

test("nothing starts from a choice the page doesn't send, or for an exam without questions", () => {
  const account = ahmed();
  for (const bad of [{ section: "nope" }, { size: 0 }, { size: 31 }, { size: "10" }, { mode: "mock" }]) {
    assert.deepEqual(start(account, bad), { refused: "bad" }, JSON.stringify(bad));
  }
  assert.deepEqual(start(account, { exam: "nope" }), { refused: "unknown" });
  const sales = getExamPage("agentforce-sales-consultant");
  assert.deepEqual(start(account, { exam: sales.slug, section: "all" }), { refused: "unknown" });
  assert.equal(startFacts(account, sales).hasQuestions, false);
});
