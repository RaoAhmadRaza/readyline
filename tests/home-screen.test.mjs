// Screen 30: the ready rules, section strength, and which state and words the home screen shows.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { readyAnswer } = await import("@/lib/ready");
const { percentOf, sectionStrength } = await import("@/lib/strength");
const home = await import("@/components/home-screen/logic");
const { homeFacts, reviewsDue, SAMPLE_EMAIL, SAMPLE_STATES } = await import("@/mocks/home");
const { getExamPage } = await import("@/data/exams/pages");
const { accountCheck, newPlan } = await import("@/mocks/planStore");
const { checkItems } = await import("@/mocks/check/bank");
const { STORAGE } = await import("@/config/storage");
const orders = await import("@/mocks/checkout/orders");
const { finishAttempt, startMock } = await import("@/mocks/mock-exam/store");
const { myPlanFacts } = await import("@/mocks/my-plan/facts");

const B2C = getExamPage("b2c-commerce-developer");
const SALES = getExamPage("agentforce-sales-consultant");
const [APP, DATA, SITE, SETUP] = B2C.sections.map(({ name }) => name);
const mock = (n, date, right, [app, data, setup, site], repeated = 0) => ({
  n,
  date,
  right,
  repeated,
  sections: { [APP]: { right: app, of: 32 }, [DATA]: { right: data, of: 14 }, [SETUP]: { right: setup, of: 7 }, [SITE]: { right: site, of: 7 } },
});
// The table in docs/screens/SIGNED-IN.md
const ONE = mock(1, "2027-01-10", 46, [26, 10, 4, 6]);
const TWO = mock(2, "2027-01-16", 47, [26, 11, 4, 6]);
const THREE = mock(3, "2027-01-17", 50, [27, 11, 6, 6]);
const proofs = (answer) => answer.rules.map(({ isMet, proof }) => `${isMet ? "✓" : "–"} ${proof}`);

test("ready rules after mock 1", () => {
  const answer = readyAnswer([ONE], B2C, "2027-01-14");
  assert.equal(answer.isReady, false);
  assert.equal(answer.sentence, "Not yet. One good mock so far.");
  assert.deepEqual(proofs(answer), ["– Not yet · 46, one more to go", "✓ 0 repeated", "– Checked after mock 2", "✓ 4 days ago"]);
});

test("ready rules after mock 2: Setup holds it back", () => {
  const answer = readyAnswer([ONE, TWO], B2C, "2027-01-16");
  assert.equal(answer.sentence, "Not yet. Setup is under 60%.");
  assert.deepEqual(proofs(answer), ["✓ 46, then 47", "✓ 0 repeated", "– Not yet · Setup 8 of 14, 57%", "✓ Today"]);
});

test("ready after mock 3, from the last two mocks only", () => {
  const answer = readyAnswer([ONE, TWO, THREE], B2C, "2027-01-17");
  assert.equal(answer.isReady, true);
  assert.equal(answer.sentence, "Ready. Two good mocks, no weak section.");
  assert.deepEqual(proofs(answer), ["✓ 47, then 50", "✓ 0 repeated", "✓ Setup 10 of 14, 71%", "✓ Today"]);
});

test("no mock: no answer yet", () => assert.equal(readyAnswer([], B2C, "2027-01-14"), null));

test("a low mock names the distance to the ready line, which is higher for the other exam", () => {
  const low = { ...ONE, right: 35 };
  assert.equal(readyAnswer([low], B2C, "2027-01-14").sentence, "Not yet. You're 10 below the ready line.");
  assert.equal(proofs(readyAnswer([low], B2C, "2027-01-14"))[0], "– Not yet · 35, needs 45");
  assert.equal(readyAnswer([ONE], SALES, "2027-01-14").sentence, "Not yet. You're 4 below the ready line.");
  assert.equal(readyAnswer([low, TWO], B2C, "2027-01-16").sentence, "Not yet. One good mock so far.");
});

test("ready runs out when the latest mock is 14 days old", () => {
  const at = (today) => readyAnswer([TWO, THREE], B2C, today);
  assert.equal(at("2027-01-30").isReady, true);
  assert.equal(at("2027-01-31").isReady, false);
  assert.equal(at("2027-01-31").sentence, "Not yet. Your latest mock is 14 days old.");
  assert.equal(at("2027-01-18").rules[3].proof, "1 day ago");
});

test("repeated questions can't make anyone ready", () => {
  const answer = readyAnswer([TWO, { ...THREE, repeated: 3 }], B2C, "2027-01-17");
  assert.equal(answer.isReady, false);
  assert.equal(answer.rules[1].proof, "Not yet · 3 repeated");
  assert.equal(answer.sentence, "Not yet. 3 questions weren't new to you.");
});

test("section strength: under 60% first, then most marks at risk", () => {
  const { from, rows } = sectionStrength([ONE], B2C.sections);
  assert.deepEqual(from, [1]);
  assert.deepEqual(rows.map(({ section, pct, marks, isUnder }) => [section, pct, marks, isUnder]), [
    [SETUP, 57, 3, true],
    [APP, 81, 6, false],
    [DATA, 71, 4, false],
    [SITE, 86, 1, false],
  ]);
  const later = sectionStrength([ONE, TWO, THREE], B2C.sections);
  assert.deepEqual(later.from, [2, 3]);
  assert.equal(later.rows[0].section, APP);
});

test("exactly 60% is not under it, and just under never reads as 60%", () => {
  assert.equal(percentOf({ right: 6, of: 10 }), 60);
  assert.equal(percentOf({ right: 119, of: 200 }), 59);
  const at = (right, of) => sectionStrength([{ ...ONE, sections: { [SETUP]: { right, of } } }], B2C.sections).rows[0].isUnder;
  assert.equal(at(6, 10), false);
  assert.equal(at(119, 200), true);
});

const account = (email = SAMPLE_EMAIL, over = {}) => ({ id: "a1", email, checks: {}, plans: {}, ...over });
const sample = (state) => homeFacts(account(), B2C, { state });
const stateOf = (facts, closed) => home.homeState(facts, closed);

test("every sample state shows the state it is named after", () => {
  const expected = {
    day: "today", progress: "today", free: "today", missed: "today", unfinished: "today", done: "done", rest: "rest", first: "first", ready: "ready",
    mock: "mock", "mock-ended": "mock", "exam-day": "exam-day", after: "after", "no-plan": "no-plan", ended: "ended",
  };
  assert.deepEqual([...SAMPLE_STATES].sort(), Object.keys(expected).sort());
  for (const [name, state] of Object.entries(expected)) assert.equal(stateOf(sample(name)), state, name);
});

test("the first state that fits wins", () => {
  const { runningMock } = sample("mock");
  assert.equal(stateOf({ ...sample("exam-day"), runningMock }), "mock");
  assert.equal(stateOf({ ...sample("ready"), tasks: [] }), "ready");
  assert.equal(stateOf({ ...sample("first"), tasks: [] }), "first");
  assert.equal(stateOf({ ...sample("after"), access: "ended" }), "after");
  assert.equal(stateOf({ ...sample("no-plan"), access: "ended" }), "ended");
  assert.equal(stateOf(sample("after"), "exam-2027-01-24"), "after-closed");
});

test("a target date that has passed never asks how the exam went", () => {
  const facts = sample("after");
  const target = { ...facts, isReady: false, plan: { ...facts.plan, isTarget: true } };
  assert.equal(stateOf(target), "after-closed");
  assert.equal(stateOf({ ...target, today: facts.plan.examDate }), "rest");
});

test("the header line", () => {
  const facts = sample("day");
  const at = (today, plan = {}) => home.headerLine({ ...facts, today, plan: { ...facts.plan, ...plan } });
  assert.deepEqual(at("2027-01-14"), { date: "Thursday 14 January", rest: "10 days to your exam" });
  assert.equal(at("2026-12-21").rest, "34 days to your exam");
  assert.equal(at("2027-01-23").rest, "1 day to your exam");
  assert.equal(at("2027-01-24").rest, "Your exam is today");
  assert.deepEqual(at("2027-01-25"), { date: "Monday 25 January", rest: null });
  assert.equal(at("2027-01-14", { isTarget: true, examDate: "2027-02-14" }).rest, "Working towards 14 February");
  assert.equal(home.headerLine(sample("no-plan")), null);
});

test("today's minutes are the sum of what is left", () => {
  assert.equal(home.todayTitle(sample("day").tasks), "45 minutes today.");
  assert.equal(home.todayTitle(sample("progress").tasks), "36 minutes left today.");
  assert.equal(home.todayTitle(sample("done").tasks), "Done for today.");
  assert.equal(home.tomorrowLine(30), "Tomorrow: 30 minutes.");
  assert.equal(home.tomorrowLine(0), "Tomorrow: a rest day.");
  assert.equal(home.tomorrowLine(null), null);
});

test("tasks: words, buttons and addresses", () => {
  const [reviews, practise, read] = sample("day").tasks.map((task) => home.taskView(task, B2C));
  assert.deepEqual([reviews.name, reviews.detail, reviews.minutes, reviews.button, reviews.href], ["Reviews", "6 questions", 9, "Start reviews", `/exams/${B2C.slug}/reviews`]);
  assert.deepEqual([practise.detail, practise.minutes, practise.button, practise.href], ["20 Setup questions", 30, "Start practice", `/exams/${B2C.slug}/practice?section=setup&size=20`]);
  assert.deepEqual([read.detail, read.minutes, read.button, read.href], ["Cartridge paths", 6, "Start reading", `/exams/${B2C.slug}/guide/setup#cartridge-paths`]);
  const mockTask = home.taskView({ id: "m", type: "mock", n: 2, minutes: 105, isDone: false }, B2C);
  assert.deepEqual([mockTask.name, mockTask.detail, mockTask.button], ["Mock 2", "60 questions, timed", "Go to mock 2"]);
  assert.equal(home.taskView({ id: "r", type: "reviews", dueCount: 0, minutes: 120, isDone: false }, B2C).detail, "Reviews only, nothing new");
  assert.equal(home.sectionSlug(SALES.sections.at(-1)), "predictive-and-generative-ai");
});

test("the moved line", () => {
  assert.equal(home.movedLine({ from: ["2027-01-12"], to: "2027-01-16" }), "We moved Tuesday's work to Saturday.");
  assert.equal(home.movedLine({ from: ["2027-01-11", "2027-01-12", "2027-01-13"], to: "2027-01-16" }), "We moved 3 days of work to the days ahead.");
});

const MINUTES = { mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 };
const learner = (exam, today, inputs = {}) => {
  const record = newPlan(exam, "g", { examDate: "2027-01-24", noDate: false, minutes: MINUTES, timeZone: "UTC", ...inputs }, null, "2026-12-21");
  return homeFacts(account("someone@example.com", { plans: { [exam.slug]: record } }), exam, { today });
};

test("another learner gets their own plan, free access and nothing invented", () => {
  const facts = learner(B2C, "2026-12-21");
  assert.equal(stateOf(facts), "first");
  assert.equal(facts.access, "free");
  assert.deepEqual(facts.mocks, []);
  assert.ok(facts.tasks.every(({ isDone }) => !isDone));
  assert.equal(stateOf(homeFacts(account("new@example.com"), B2C, {})), "no-plan");
});

test("after buying access, Home follows the same plan as My plan, with its mocks", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-21T12:00:00Z") });
  const record = newPlan(B2C, "g", { examDate: "2027-01-24", noDate: false, minutes: MINUTES, timeZone: "UTC" }, null, "2026-12-21");
  const own = { ...account("buyer@example.com", { plans: { [B2C.slug]: record } }), id: "buyer" };
  const at = (day) => {
    t.mock.timers.setTime(Date.parse(`${day}T12:00:00Z`));
    return homeFacts(own, B2C);
  };
  assert.deepEqual([at("2026-12-21").access, at("2026-12-21").plan.nextMock], ["free", null]);

  const { order } = orders.startOrder(own, { exams: [B2C.slug], country: "AE", company: null, totalCents: 2520, isSample: false });
  orders.settleSample(own.id, order.id, "paid");
  t.mock.timers.tick(3000);
  const [first, second] = record.plan.mocks;
  assert.deepEqual([homeFacts(own, B2C).access, homeFacts(own, B2C).plan.nextMock], ["full", first]);
  const onMockDay = at(first.date);
  assert.ok(onMockDay.tasks.some(({ type, n }) => type === "mock" && n === 1), "mock 1 is today's work");
  assert.deepEqual(onMockDay.tasks.map(({ id }) => id), myPlanFacts(own, B2C, null).plan.tracked.days[0].tasks.map(({ id }) => id), "the same tasks as My plan");

  const { attempt } = startMock(own.id, B2C.slug, 1, 1);
  finishAttempt(attempt.id);
  const after = homeFacts(own, B2C);
  assert.deepEqual([after.mocks.length, after.plan.nextMock], [1, second], "the result shows, and mock 2 is next");
  assert.ok(after.tasks.find(({ type }) => type === "mock").isDone);

  const ended = at("2027-12-22");
  assert.deepEqual([ended.access, ended.plan.nextMock], ["ended", null], "a year later");
});

/** A finished check, as the site serves it, with the first question wrong. */
const ANSWERS = Object.fromEntries(checkItems(B2C.slug, "A").slice(0, 10).map(({ id }, i) => [id, { correct: i > 0, dontKnow: false, at: "2026-12-21T09:00:00.000Z" }]));

test("reviews that are due show today, before the first practice set, and match the menu", () => {
  const record = newPlan(B2C, "g", { examDate: "2027-01-24", noDate: false, minutes: MINUTES, timeZone: "UTC" }, accountCheck(B2C, ANSWERS), "2026-12-21");
  const own = account("someone@example.com", { id: "a3", checks: { [B2C.slug]: ANSWERS }, plans: { [B2C.slug]: record } });
  const facts = homeFacts(own, B2C, { today: "2026-12-22" });
  assert.deepEqual(facts.tasks.filter(({ type }) => type === "reviews").map(({ dueCount }) => dueCount), [1]);
  assert.equal(stateOf(facts), "today");
  assert.equal(stateOf(homeFacts(own, B2C, { today: "2026-12-21" })), "first");
});

test("a check without a plan still says what is weak", () => {
  const { plan, check } = homeFacts(account("someone@example.com", { checks: { [B2C.slug]: ANSWERS } }), B2C, {});
  assert.equal(plan, null);
  assert.equal(check.length, 4);
  assert.ok(check.some(({ atRisk }) => atRisk > 0));
});

test("a passed date: a plan's own target is never called the exam date", () => {
  assert.deepEqual(home.passedWords(false), { title: "Your exam date has passed.", action: "Change my exam date" });
  assert.deepEqual(home.passedWords(true), { title: "Your target date has passed.", action: "Choose a new date" });
});

test("a free learner never gets more than 10 new questions or a mock", () => {
  for (const exam of [B2C, SALES]) {
    for (let day = 0; day < 34; day++) {
      const today = new Date(Date.UTC(2026, 11, 21 + day)).toISOString().slice(0, 10);
      const { tasks, plan } = learner(exam, today);
      assert.ok(tasks.every(({ type }) => type !== "mock"), today);
      assert.ok(tasks.reduce((sum, { questions = 0 }) => sum + questions, 0) <= 10, today);
      assert.equal(plan.nextMock, null);
    }
  }
});

test("a study day that held only a mock still has something for a free learner", () => {
  assert.ok(learner(B2C, "2027-01-10").tasks.length > 0);
});

test("a sample state is for the sample learner only", () => {
  assert.equal(stateOf(homeFacts(account("other@example.com"), B2C, { state: "ready" })), "no-plan");
  assert.equal(stateOf(sample("nonsense")), "today");
});

test("the menu's review count is today's reviews", () => {
  assert.equal(reviewsDue(account(), B2C), 6);
  assert.equal(reviewsDue(account("other@example.com", { id: "a2" }), B2C), 0);
});

test("what this page keeps is on the privacy page's list", () => {
  for (const key of ["rl_home_closed", "rl:home-done"]) assert.ok(STORAGE.some((entry) => entry.key === key), key);
});

test("where the strength comes from, and the address of a result", () => {
  assert.deepEqual([[[1], false], [[2, 3], false], [[1], true], [[2, 3], true], [[], true]].map(([from, hasPractice]) => home.sourceLine(from, hasPractice)), [
    "From mock 1.",
    "From mocks 2 and 3.",
    "From mock 1 and your practice.",
    "From mocks 2, 3 and your practice.",
    "From your practice.",
  ]);
  assert.equal(home.resultHref(B2C, sample("day").mocks.at(-1)), `/exams/${B2C.slug}/mocks/sample-1/result`);
  assert.equal(home.setHref(B2C, sample("unfinished").unfinishedSet.id), `/exams/${B2C.slug}/practice/sample`);
});
