// A real learner's numbers agree on home, My plan, Mocks, Reviews, Choose practice and the end of a set.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { homeState } = await import("@/components/home-screen/logic");
const { listView } = await import("@/components/mock-start/logic");
const { myPlanView } = await import("@/components/my-plan/logic");
const { dueOn, reviewsView } = await import("@/components/reviews/logic");
const { getExamPage } = await import("@/data/exams/pages");
const { addDays } = await import("@/lib/planBuilder");
const { changePlan } = await import("@/mocks/account/plan");
const { checkItems } = await import("@/mocks/check/bank");
const orders = await import("@/mocks/checkout/orders");
const { examDayFacts } = await import("@/mocks/exam-day/facts");
const { homeFacts, reviewsDue } = await import("@/mocks/home");
const { getMockList } = await import("@/mocks/mock-exam/list");
const mocks = await import("@/mocks/mock-exam/store");
const { myPlanFacts } = await import("@/mocks/my-plan/facts");
const { accountCheck, newPlan } = await import("@/mocks/planStore");
const { doneFacts } = await import("@/mocks/practice/done");
const { tickPlan } = await import("@/mocks/practice/plan");
const { startFacts, startSet } = await import("@/mocks/practice/start");
const practice = await import("@/mocks/practice/store");
const { reviewsFacts, startReviews } = await import("@/mocks/reviews/page");

const exam = getExamPage("b2c-commerce-developer");
const FRI = "2027-01-01";
/** Saturdays are the only days with room for a mock: 9 and 16 January. */
const WEEK = { mon: 45, tue: 45, wed: 45, thu: 45, fri: 45, sat: 120, sun: 0 };
let count = 0;

/** A new account on Friday 1 January, with `missed` of the ten check questions wrong. */
function learner(t, { missed = 0, examDate = "2027-01-22", minutes = WEEK } = {}) {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse(`${FRI}T09:00:00Z`) });
  const id = `numbers-${(count += 1)}`;
  const answers = Object.fromEntries(checkItems(exam.slug, "A").slice(0, 10).map((item, i) => [item.id, { correct: i >= missed, dontKnow: false, at: `${FRI}T08:00:00.000Z` }]));
  const inputs = { examDate, noDate: false, minutes, timeZone: "UTC" };
  return { id, email: `${id}@example.com`, checks: { [exam.slug]: answers }, plans: { [exam.slug]: newPlan(exam, id, inputs, accountCheck(exam, answers), FRI) } };
}
const goTo = (t, date, time = "09:00") => t.mock.timers.setTime(Date.parse(`${date}T${time}:00Z`));
function buy(t, account) {
  const { order } = orders.startOrder(account, { exams: [exam.slug], country: "AE", company: null, totalCents: 2520, isSample: false });
  orders.settleSample(account.id, order.id, "paid");
  t.mock.timers.tick(3000);
}
function takeMock(account, n) {
  const { attempt } = mocks.startMock(account.id, exam.slug, n, n);
  mocks.finishAttempt(attempt.id);
  return attempt.id;
}
const setAt = (account, url) => practice.getSet(url.split("/").at(-1), account.id);
function answerAll(account, set, isRight) {
  set.items.forEach(({ key }, i) => practice.answer(set, isRight(i) ? { n: i + 1, selected: key.correctOptionIds, dontKnow: false } : { n: i + 1, selected: [], dontKnow: true }));
  practice.finishSet(set);
  tickPlan(account, set);
  return set;
}
const practise = (account, { isRight = () => true, section = "setup", size = 10 } = {}) => answerAll(account, setAt(account, startSet(account, { exam: exam.slug, section, size, mode: "practice" }).url), isRight);
const review = (account, isRight = () => true) => answerAll(account, setAt(account, startReviews(account, exam, { from: "due" })), isRight);

const home = (account) => homeFacts(account, exam);
const plan = (account) => myPlanFacts(account, exam, null).plan;
const view = (account) => myPlanView(myPlanFacts(account, exam, null));
/** The reviews on each day of My plan that has any. */
const reviewDays = (account) => Object.fromEntries(plan(account).tracked.days.flatMap(({ date, tasks }) => tasks.flatMap(({ type, dueCount }) => (type === "reviews" && dueCount ? [[date, dueCount]] : []))));

// ---------------------------------------------------------------- 1. Home knows what was practised

test("home leaves “Start here” after the first answer, and shows the set to go on with", (t) => {
  const account = learner(t);
  assert.equal(homeState(home(account)), "first");
  const set = setAt(account, startSet(account, { exam: exam.slug, section: "setup", size: 10, mode: "practice" }).url);
  practice.answer(set, { n: 1, selected: set.items[0].key.correctOptionIds, dontKnow: false });
  set.current = 2;
  assert.deepEqual([homeState(home(account)), home(account).unfinishedSet], ["today", { id: set.id, name: "Setup", at: 2, size: 10 }]);
  assert.equal(startFacts(account, exam).unfinished.id, set.id, "the same one as on Choose practice");
  for (let n = 2; n <= 10; n += 1) practice.answer(set, { n, selected: set.items[n - 1].key.correctOptionIds, dontKnow: false });
  practice.finishSet(set);
  assert.equal(home(account).unfinishedSet, null);
  assert.equal(homeState(home(account)), "today", "and never back to the first visit");
});

// ---------------------------------------------------------------- 2. One date for the next mock

const longDay = (iso) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(Date.parse(iso));
/** What each page says about the mocks that are left. */
async function nextDates(account) {
  const list = listView(await getMockList(account, exam));
  const days = (all) => all.flatMap(({ date, tasks }) => tasks.flatMap(({ type, n, doneOn }) => (type === "mock" && !doneOn ? [`${n} ${date}`] : [])));
  return { home: home(account).plan.nextMock, mocks: [list.card.planned, ...list.later], plan: days(plan(account).tracked.days), examDay: days(examDayFacts(account, exam, null).plan.days) };
}

test("a mock taken early counts that day, and the ones that are left take the planned days", async (t) => {
  const account = learner(t);
  buy(t, account);
  assert.deepEqual((await nextDates(account)).plan, ["1 2027-01-09", "2 2027-01-16"]);
  assert.deepEqual(view(account).notice?.mockShortfall, { needed: 3, scheduled: 2, reason: "" });
  takeMock(account, 1);
  assert.deepEqual(await nextDates(account), {
    home: { n: 2, date: "2027-01-09" },
    mocks: [`Planned for ${longDay("2027-01-09")}`, `Mock 3 · planned for ${longDay("2027-01-16")}`],
    plan: ["2 2027-01-09", "3 2027-01-16"],
    examDay: ["2 2027-01-09", "3 2027-01-16"],
  });
  const { later, notice, tasks } = view(account);
  assert.equal(notice?.mockShortfall, undefined, "two mocks left, and two days");
  assert.match(later.map(({ label }) => label).join(), /Mock 2 on Sat 9 Jan.*Mock 3 on Sat 16 Jan/);
  assert.ok(tasks[FRI].some(({ name, isDone }) => name === "Mock 1" && isDone), "it is on the day it was taken");
  assert.doesNotMatch(JSON.stringify(later), /Mock 1/);

  const { changes } = changePlan(account, exam, null, { examDate: "2027-01-29" }, true);
  assert.ok(changes.some(({ text }) => text.startsWith("Mock 2 moves from Sat 9 to")), JSON.stringify(changes));

  goTo(t, "2027-01-09");
  takeMock(account, 2);
  const after = await nextDates(account);
  assert.deepEqual([after.home, after.plan, after.mocks], [{ n: 3, date: "2027-01-16" }, ["3 2027-01-16"], [`Planned for ${longDay("2027-01-16")}`]]);
  assert.equal(plan(account).tracked.past.find(({ date }) => date === FRI).mock.n, 1);
});

test("with a day for every mock, one taken early frees its own day and moves no other", async (t) => {
  const account = learner(t, { examDate: "2027-01-24", minutes: { ...WEEK, sun: 120 } });
  buy(t, account);
  const [first, second, third] = plan(account).tracked.days.filter(({ tasks }) => tasks.some(({ type }) => type === "mock")).map(({ date }) => date);
  takeMock(account, 1);
  const { home: next, plan: left } = await nextDates(account);
  assert.deepEqual([next, left], [{ n: 2, date: second }, [`2 ${second}`, `3 ${third}`]]);
  const freed = plan(account).tracked.days.find(({ date }) => date === first);
  assert.ok(freed.tasks.length > 0 && freed.tasks.every(({ type }) => type !== "mock"), "a study day is never empty");
  // Nobody is told that the freed day was missed.
  goTo(t, addDays(first, 1));
  const past = plan(account).tracked.past.find(({ date }) => date === first);
  assert.deepEqual([past.mock, past.isPart], [null, false]);
});

test("a missed mock moves on every page", async (t) => {
  const account = learner(t, { examDate: "2027-01-24", minutes: { ...WEEK, sun: 120 } });
  buy(t, account);
  const [first] = (await nextDates(account)).plan;
  goTo(t, addDays(first.slice(2), 1));
  const { home: next, mocks: [planned], plan: left } = await nextDates(account);
  assert.equal(left[0], `1 ${next.date}`);
  assert.equal(planned, next.date === addDays(first.slice(2), 1) ? "Planned for today" : `Planned for ${longDay(next.date)}`);
});

test("a mock that runs or ends today is today's, and a new plan keeps it there", async (t) => {
  const account = learner(t);
  buy(t, account);
  goTo(t, "2027-01-09");
  mocks.startMock(account.id, exam.slug, 1, 1);
  assert.deepEqual((await nextDates(account)).plan, ["1 2027-01-09", "2 2027-01-16"]);
  mocks.finishAttempt(mocks.unfinishedAttempt(account.id, exam.slug).id);
  account.plans[exam.slug].inputs.minutes = { ...WEEK, sun: 120 };
  assert.ok("changes" in changePlan(account, exam, null, { examDate: "2027-01-22" }, true));
  assert.deepEqual((await nextDates(account)).plan, ["2 2027-01-16"], "never a second mock on the same day");
});

// ---------------------------------------------------------------- 3. Reviews

test("My plan, home, the menu and the end of a set follow the real review list", (t) => {
  const account = learner(t, { missed: 9 });
  // Without a list of their own, a guest's plan follows the same rule: 1 day, then 3 and 7 after each review. Sunday is a rest day.
  const guest = account.plans[exam.slug].plan.days.flatMap(({ date, tasks }) => tasks.flatMap(({ type, dueCount }) => (type === "reviews" && dueCount ? [[date, dueCount]] : [])));
  assert.deepEqual(guest, [["2027-01-02", 9], ["2027-01-05", 9], ["2027-01-12", 9]]);

  practise(account, { isRight: (i) => i >= 4 });
  assert.deepEqual(reviewDays(account), { "2027-01-02": 13, "2027-01-05": 13, "2027-01-12": 13 });
  const coming = Object.fromEntries(reviewsView(reviewsFacts(account, exam)).due.coming.map(({ date, count }) => [date, count]));
  assert.deepEqual([coming["2027-01-02"], coming["2027-01-04"]], [13, 0]);

  goTo(t, "2027-01-02");
  const reviewsToday = () => home(account).tasks.find(({ type }) => type === "reviews");
  assert.deepEqual([reviewsToday().dueCount, reviewsDue(account, exam), startFacts(account, exam).reviews.count, reviewDays(account)["2027-01-02"]], [13, 13, 13, 13]);
  const set = review(account, (i) => i > 0);
  assert.deepEqual([reviewsToday().isDone, reviewsToday().dueCount, reviewsDue(account, exam), startFacts(account, exam).reviews], [true, 13, 0, null], "done, and still on the day");
  assert.equal(doneFacts(set, account, exam).reviewsDue, 0);
  const waiting = reviewsFacts(account, exam).mistakes.map(dueOn);
  assert.deepEqual([waiting.filter((date) => date === "2027-01-03").length, waiting.filter((date) => date === "2027-01-05").length], [1, 12]);
  // The wrong one is back after 1 day: Sunday is a rest day, so Monday.
  assert.deepEqual([reviewDays(account)["2027-01-04"], reviewDays(account)["2027-01-05"]], [1, 12]);

  goTo(t, "2027-01-04");
  assert.equal(plan(account).tracked.past.find(({ date }) => date === "2027-01-02").tasks, 1, "yesterday's reviews were done");
});

test("more reviews than planned never make a day too long, and ticked work stays", (t) => {
  const account = learner(t, { missed: 9 });
  buy(t, account);
  practise(account, { isRight: () => false, section: "all", size: 30 });
  for (const { date, minutes, tasks, isExam } of plan(account).tracked.days) {
    if (isExam || tasks.some(({ type }) => type === "mock")) continue;
    assert.ok(tasks.reduce((sum, task) => sum + task.minutes, 0) <= minutes, date);
  }
});

test("missed reviews wait on the next study day, and days without any weren't missed", (t) => {
  const account = learner(t, { missed: 1 });
  goTo(t, "2027-01-06");
  const { tracked } = plan(account);
  assert.equal(tracked.days[0].tasks.find(({ type }) => type === "reviews").dueCount, 1);
  assert.equal(reviewsDue(account, exam), 1);
  review(account);
  const after = plan(account).tracked.days[0].tasks.filter(({ type }) => type === "reviews");
  assert.deepEqual(after.map(({ dueCount, doneOn }) => [dueCount, doneOn]), [[1, "2027-01-06"]], "one line, ticked");
});

test("a rest day keeps quiet, and the menu still counts what the reviews page shows", (t) => {
  const account = learner(t, { missed: 2 });
  goTo(t, "2027-01-03");
  assert.deepEqual([homeState(home(account)), reviewsDue(account, exam), reviewDays(account)["2027-01-04"]], ["first", 2, 2]);
});

// ---------------------------------------------------------------- 5. Strength

test("finished practice counts the same on the end page, Choose practice and home, and never towards ready", (t) => {
  const account = learner(t);
  buy(t, account);
  const setup = () => startFacts(account, exam).rows.find(({ slug }) => slug === "setup").strength;
  assert.equal(setup(), null);
  practise(account, { isRight: (i) => i < 4 });
  assert.deepEqual(setup(), { pct: 40, isWeak: true, isEarly: true }, "ten answers: an early estimate");
  assert.deepEqual(home(account).practice, { Setup: { right: 4, of: 10 } });

  takeMock(account, 1);
  const before = home(account);
  const set = practise(account, { isRight: () => false, size: 20 });
  const { strength } = doneFacts(set, account, exam);
  const inMock = before.mocks[0].sections.Setup;
  assert.deepEqual(strength, { section: "Setup", before: { right: inMock.right + 4, of: inMock.of + 10 }, after: { right: inMock.right + 4, of: inMock.of + 30 } });
  assert.equal(setup().pct, Math.round((100 * strength.after.right) / strength.after.of));
  assert.equal(setup().isEarly, false);
  assert.equal(home(account).isReady, before.isReady);

  const open = setAt(account, startSet(account, { exam: exam.slug, section: "setup", size: 10, mode: "exam" }).url);
  practice.saveProgress(open, account.id, { answers: { 1: open.items[0].key.correctOptionIds } });
  assert.deepEqual(home(account).practice.Setup.of, 30, "an exam-style set says nothing before its end");
});

test("a deleted or another learner's practice never counts", (t) => {
  const account = learner(t);
  practise(account);
  assert.deepEqual(homeFacts({ ...account, id: "somebody-else" }, exam).practice, {});
});

// ---------------------------------------------------------------- Free accounts

test("a free learner gets practice on every study day while there is some, never more than ten, and it ticks itself", (t) => {
  const account = learner(t, { examDate: "2027-02-05" });
  const days = plan(account).tracked.days.filter(({ rest, isExam }) => !rest && !isExam);
  const asked = days.map(({ tasks }) => tasks.reduce((sum, { questions = 0 }) => sum + questions, 0));
  assert.ok(asked.every((questions) => questions <= 10));
  assert.ok(asked.slice(0, 15).every((questions) => questions > 0), asked.join());
  const extra = days.find(({ tasks }) => tasks.some(({ id }) => id.endsWith("/practice")));
  goTo(t, extra.date);
  const section = extra.tasks.find(({ type }) => type === "drill").section;
  const slug = startFacts(account, exam).rows.find(({ name }) => name === section).slug;
  practise(account, { section: slug });
  assert.ok(plan(account).tracked.days[0].tasks.find(({ type }) => type === "drill").doneOn, "ticked");
  assert.equal(home(account).tasks.find(({ type }) => type === "drill").isDone, true);
});

test("with the free questions of the day used up, in any section, no practice is left open today", (t) => {
  for (const section of ["setup", "all"]) {
    const account = learner(t);
    const drill = () => home(account).tasks.find(({ type }) => type === "drill");
    assert.deepEqual([drill().section, drill().isDone], ["Application development", false]);
    practise(account, { section, size: 10 });
    assert.equal(startFacts(account, exam).freeLeft, 0);
    assert.equal(drill().isDone, true, section);
    t.mock.timers.reset();
  }
});
