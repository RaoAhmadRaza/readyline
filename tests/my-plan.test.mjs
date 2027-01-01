// Screen 22: what each state says, ticking, where missed work goes, and what stays when the plan is built again.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { myPlanView } = await import("@/components/my-plan/logic");
const { QUESTION_BANK } = await import("@/config/questionBank");
const { getExamPage } = await import("@/data/exams/pages");
const { addDays } = await import("@/lib/planBuilder");
const { PLAN_CONFIG } = await import("@/lib/planConfig");
const { readyToRebuild, trackPlan } = await import("@/lib/planProgress");
const { deleteEverything } = await import("@/mocks/account/facts");
const { changePlan, savedPlan } = await import("@/mocks/account/plan");
const { homeFacts, SAMPLE_EMAIL } = await import("@/mocks/home");
const { newPlan } = await import("@/mocks/planStore");
const { myPlanFacts, tickReading } = await import("@/mocks/my-plan/facts");
const { tickTask } = await import("@/mocks/my-plan/progress");

const exam = getExamPage("b2c-commerce-developer");
const TODAY = "2027-01-14";
const SAMPLES = [null, "missed", "no-date", "free", "last-days", "exam-day", "passed", "tight", "late", "ended", "no-plan"];
let n = 0;
const paid = () => ({ id: `my-plan-${(n += 1)}`, email: `paid-my-plan-${n}@example.com`, checks: {}, plans: {} });
/** Home shows its sample day to this address only. */
const sampleLearner = () => ({ ...paid(), email: SAMPLE_EMAIL });
const see = (account, sample = null) => myPlanView(myPlanFacts(account, exam, sample));
const allTasks = (view) => Object.values(view.tasks).flat();
const words = ({ name, detail, minutes }) => `${name}: ${detail}, ${minutes} min`;

test("the sample learner sees the numbers of SIGNED-IN.md, the same as Home", () => {
  const account = sampleLearner();
  const view = see(account);
  assert.equal(view.title, "10 days to go. Setup is next.");
  assert.deepEqual([view.date, view.studyDays, view.mocksLeft, view.summary.weeklyMinutes], ["Sunday 24 January 2027", "6 days a week", 2, 405]);
  assert.equal(view.moved, null);
  assert.equal(view.notice, null);
  assert.deepEqual(view.week.map(({ date }) => date), Array.from({ length: 7 }, (_, i) => addDays(TODAY, i)));
  assert.deepEqual(view.tasks[TODAY].map(words), ["Reviews: 6 questions, 9 min", "Practise: 20 Setup questions, 30 min", "Read: Cartridge paths, 6 min"]);
  assert.deepEqual(["2027-01-16", "2027-01-17"].map((date) => view.tasks[date].find(({ type }) => type === "mock").name), ["Mock 2", "Mock 3"]);
  assert.deepEqual(view.later.map(({ range, label }) => `${range}: ${label}`), ["21–24 Jan: Light review · Fri, 22 Jan and Sat, 23 Jan reviews only · Exam on Sun, 24 Jan".replaceAll(", ", " ")]);

  const home = homeFacts(account, exam);
  assert.deepEqual(home.tasks.map(({ type, minutes }) => [type, minutes]), view.tasks[TODAY].map(({ type, minutes }) => [type, minutes]));
});

test("a finished day has a tick, and a missed one only says where its work went", () => {
  const { done } = see(paid());
  assert.equal(done.range, "21 December to 13 January");
  assert.deepEqual(done.rows.find(({ date }) => date === "Sun 10 Jan"), { date: "Sun 10 Jan", line: "Mock 1 · 46 of 60", isTicked: true });
  assert.deepEqual(done.rows.find(({ date }) => date === "Thu 7 Jan"), { date: "Thu 7 Jan", line: "Moved to Saturday", isTicked: false });
});

test("every state says what the screen's file says", () => {
  const titles = Object.fromEntries(SAMPLES.map((sample) => [sample, see(paid(), sample)]));
  assert.equal(titles.missed.moved.line, "We moved Thursday's work to Saturday.");
  assert.equal(titles["no-date"].title, "Working towards 25 February.");
  assert.deepEqual([titles["no-date"].examDate, titles["no-date"].date], [null, "No date yet"]);
  assert.equal(titles["last-days"].title, "2 days to go. Nothing new now.");
  assert.equal(titles["exam-day"].title, "Your exam is today.");
  assert.deepEqual([titles.passed.state, titles.passed.title, titles.passed.askHref], ["passed", "How did it go?", "/exams/b2c-commerce-developer/exam-day"]);
  assert.equal(titles["no-plan"].state, "no-plan");
  assert.deepEqual(titles.tight.notice, { timeShort: { coveragePct: 33, suggestedDate: "2027-02-14" } });
  assert.ok(titles.late.notice.mockShortfall);
  for (const [sample, view] of Object.entries(titles)) assert.doesNotMatch(JSON.stringify({ ...view, sample: "", version: "" }), /behind|streak|missed|undefined|NaN/i, sample);
});

test("in the last two days there are only reviews", () => {
  for (const sample of SAMPLES.filter((one) => !["no-plan", "passed"].includes(one))) {
    const { plan } = myPlanFacts(paid(), exam, sample);
    const last = plan.tracked.days.filter(({ date, isExam }) => date >= addDays(plan.examDate, -PLAN_CONFIG.reviewOnlyDays) && !isExam);
    assert.ok(last.flatMap(({ tasks }) => tasks).every(({ type }) => type === "reviews"), String(sample));
  }
});

test("a free account gets no mocks and at most ten new questions a day", () => {
  const { isFree, plan } = myPlanFacts(paid(), exam, "free");
  assert.equal(isFree, true);
  assert.equal(see(paid(), "free").mocksLeft, null);
  for (const { date, tasks } of plan.tracked.days) {
    assert.ok(tasks.every(({ type }) => type !== "mock"), date);
    assert.ok(tasks.reduce((sum, { type, questions = 0 }) => sum + (type === "drill" ? questions : 0), 0) <= QUESTION_BANK.freePerDay, date);
  }
});

test("reading is ticked by hand; everything else, other plans and other learners are left alone", () => {
  const account = sampleLearner();
  const { version, tasks } = see(account);
  const [reviews, , reading] = tasks[TODAY];
  assert.deepEqual(tasks[TODAY].map(({ isByHand }) => isByHand), [false, false, true]);
  assert.equal(tickReading(account, exam, null, version, reviews.id, true), "unknown");
  assert.equal(tickReading(account, exam, null, version, "2027-01-14/9", true), "unknown");
  assert.equal(tickReading(account, exam, null, "another.1", reading.id, true), "unknown");
  assert.equal(tickReading(account, exam, null, version, reading.id, true), "saved");
  assert.deepEqual(see(account).tasks[TODAY].map(({ isDone }) => isDone), [false, false, true]);
  assert.deepEqual(homeFacts(account, exam).tasks.map(({ isDone }) => isDone), [false, false, true], "Home shows the same tick");
  assert.ok(allTasks(see(paid())).every(({ isDone }) => !isDone));
  assert.equal(tickReading(account, exam, null, version, reading.id, false), "saved");
  assert.equal(see(account).tasks[TODAY][2].isDone, false);
  tickReading(account, exam, null, version, reading.id, true);
  deleteEverything(account);
  assert.equal(see(account).tasks[TODAY][2].isDone, false, "a deleted account leaves no ticks");
});

test("a new date keeps today's work and its ticks, and read topics don't come back", () => {
  const account = paid();
  const before = see(account);
  tickReading(account, exam, null, before.version, before.tasks[TODAY][2].id, true);
  const friday = before.tasks["2027-01-15"][0];
  tickReading(account, exam, null, before.version, friday.id, true);
  assert.ok("changes" in changePlan(account, exam, null, { examDate: "2027-01-31" }, false));

  const after = see(account);
  assert.equal(after.title, "17 days to go. Setup is next.");
  assert.deepEqual(after.tasks[TODAY].slice(0, 3).map(words), before.tasks[TODAY].map(words));
  assert.equal(after.tasks[TODAY][2].isDone, true);
  const topics = myPlanFacts(account, exam, null).plan.tracked.days.flatMap(({ tasks }) => tasks).filter(({ type }) => type === "read").map(({ topic }) => topic);
  assert.equal(new Set(topics).size, topics.length, "no topic twice");
  assert.equal(after.done.range, before.done.range, "the past stays");
  assert.deepEqual(after.done.rows, before.done.rows);
  assert.equal(tickReading(account, exam, null, before.version, friday.id, false), "unknown", "a tick for the old plan is refused");
});

/** Saturday 16 January of the sample plan: mock 2 is today, and there is reading on Monday 18. */
const MOCK_DAY = { name: "mock-day", today: "2027-01-16", mocksStarted: 1 };
const kinds = ({ record }, date) => record.plan.days.find((day) => day.date === date).tasks.map(({ type }) => type);

test("a new date never drops today's mock because something else was ticked", () => {
  const rebuilt = (examDate, tick) => {
    const account = paid();
    const { record, progress } = savedPlan(account, exam, MOCK_DAY);
    const day = record.plan.days.find(({ date }) => date === "2027-01-18");
    const id = `${day.date}/${day.tasks.findIndex(({ type }) => type === "read")}`;
    if (tick) tickTask({ account, exam: exam.slug, sample: MOCK_DAY.name }, record.plan, progress, id, MOCK_DAY.today);
    changePlan(account, exam, MOCK_DAY, { examDate }, false);
    return savedPlan(account, exam, MOCK_DAY);
  };
  assert.deepEqual(kinds(rebuilt("2027-01-25", false), MOCK_DAY.today), ["reviews", "mock"]);
  for (const examDate of ["2027-01-25", "2027-01-26", "2027-01-31", "2027-02-20"]) {
    const [plain, ticked] = [rebuilt(examDate, false), rebuilt(examDate, true)];
    assert.deepEqual(kinds(ticked, MOCK_DAY.today).filter((type) => type !== "read"), kinds(plain, MOCK_DAY.today).filter((type) => type !== "read"), `today's work, exam on ${examDate}`);
    assert.deepEqual(ticked.record.plan.mocks, plain.record.plan.mocks, `the mocks, exam on ${examDate}`);
    assert.equal(ticked.progress.done[`${MOCK_DAY.today}/0`], MOCK_DAY.today, "the ticked reading stays ticked");
    const topics = ticked.record.plan.days.flatMap(({ tasks }) => tasks).flatMap(({ href }) => href ?? []);
    assert.equal(new Set(topics).size, topics.length, "and doesn't come back");
  }
});

test("reviews done today don't take the mock away either, and don't come back", () => {
  const plan = small([120, reviews(6, 9), mock(1)], [45, read(45)], [120, drill(20)], ...LAST);
  const { done, progress } = readyToRebuild(plan, { past: [], done: { [`${plan.builtOn}/0`]: plan.builtOn } }, [], plan.builtOn, true);
  assert.deepEqual([done.today.map(({ type }) => type), done.isTodayOpen], [["reviews"], true]);
  assert.deepEqual(progress.done, { [`${plan.builtOn}/0`]: plan.builtOn });
  const inputs = { examDate: "2027-01-09", noDate: false, minutes: { mon: 120, tue: 45, wed: 45, thu: 45, fri: 45, sat: 45, sun: 45 }, timeZone: "UTC" };
  const next = newPlan(exam, "g", inputs, null, plan.builtOn, { done });
  assert.deepEqual(next.plan.days[0].tasks.map(({ type }) => type), ["reviews", "mock"]);
});

test("a day that becomes a rest day or reviews only keeps what was ticked, and gets no new work", () => {
  const account = paid();
  const before = see(account);
  tickReading(account, exam, null, before.version, before.tasks[TODAY][2].id, true);
  changePlan(account, exam, null, { examDate: "2027-01-16" }, false);
  assert.deepEqual(kinds(savedPlan(account, exam, null), TODAY), ["read", "reviews"], "two days before the exam");
});

test("the plan never asks for more new questions than the bank has", () => {
  const account = paid();
  changePlan(account, exam, null, { examDate: "2027-12-01" }, false);
  const asked = {};
  for (const { type, section, questions } of savedPlan(account, exam, null).record.plan.days.flatMap(({ tasks }) => tasks)) {
    if (type === "drill") asked[section] = (asked[section] ?? 0) + questions;
  }
  for (const { name, weight } of exam.sections) assert.ok((asked[name] ?? 0) <= (QUESTION_BANK.practice * weight) / 100, `${name}: ${asked[name]}`);
});

test("both answers to the time check make it go away", () => {
  for (const answer of [{ mode: "focus" }, { examDate: "2027-02-14" }]) {
    const account = paid();
    assert.ok("changes" in changePlan(account, exam, { name: "tight", today: TODAY, mocksStarted: 1, plan: "tight" }, answer, false));
    assert.equal(see(account, "tight").notice, null, JSON.stringify(answer));
  }
});

// ---- Where missed work goes, on a small plan written out here ----

const read = (minutes, topic = "Topic") => ({ type: "read", topic, section: "Setup", href: `/guide#${topic}`, minutes });
const drill = (questions) => ({ type: "drill", section: "Setup", questions, minutes: questions * 1.5 });
const mock = (number) => ({ type: "mock", n: number, minutes: 105 });
const reviews = (dueCount, minutes) => ({ type: "reviews", dueCount, minutes });
/** Mon 4 January on, one entry a day: [minutes, ...tasks]. The exam comes after the last. */
function small(...days) {
  const start = "2027-01-04";
  const list = days.map(([minutes, ...tasks], i) => ({ date: addDays(start, i), minutes, rest: minutes === 0, isToday: i === 0, isExam: false, tasks }));
  const examDate = addDays(start, days.length);
  return { id: "small", version: 1, examDate, topSection: "Setup", builtOn: start, days: [...list, { date: examDate, minutes: 0, rest: false, isToday: false, isExam: true, tasks: [] }] };
}
const track = (plan, today, { done = {}, mocks = [], isFree = false } = {}) => trackPlan({ plan, progress: { past: [], done }, mocks, today, isFree, config: PLAN_CONFIG });
const on = (tracked, date) => tracked.days.find((day) => day.date === date).tasks.map(({ id }) => id);
const LAST = [[60, reviews(0, 60)], [60, reviews(0, 60)]];

test("missed work goes to the first day with free time, never beside a mock or into the last two days", () => {
  const plan = small([45, drill(20)], [0], [45, read(45)], [120, mock(1)], [60, read(30)], ...LAST);
  const tracked = track(plan, "2027-01-05");
  assert.deepEqual(on(tracked, "2027-01-08"), ["2027-01-08/0", "2027-01-04/0"]);
  assert.deepEqual(tracked.moved, { from: ["2027-01-04"], to: "2027-01-08" });
  assert.deepEqual([tracked.past[0].movedTo, tracked.leftMinutes], ["2027-01-08", 0]);
  assert.equal(plan.days[4].tasks.length, 1, "the plan itself is not changed");
});

test("work that finds no place is counted, and the exam date stays", () => {
  const plan = small([45, drill(20)], [45, read(45)], ...LAST);
  const tracked = track(plan, "2027-01-05");
  assert.equal(tracked.leftMinutes, 30);
  assert.equal(tracked.moved, null);
  assert.equal(tracked.days.at(-1).date, plan.examDate);
});

test("a missed mock takes the first day with 105 minutes, and that day's work moves on", () => {
  const plan = small([120, mock(1)], [45, read(45)], [120, drill(20)], [60, read(30)], ...LAST);
  const tracked = track(plan, "2027-01-05");
  assert.deepEqual(on(tracked, "2027-01-06"), ["2027-01-04/0"]);
  assert.deepEqual(on(tracked, "2027-01-07"), ["2027-01-07/0", "2027-01-06/0"]);
  const taken = track(plan, "2027-01-05", { mocks: [{ n: 1, date: "2027-01-04", right: 46 }] });
  assert.equal(taken.moved, null, "a mock that was taken stays where it was");
  assert.equal(taken.past[0].mock.right, 46);
});

test("missed reviews join the next study day", () => {
  const plan = small([45, reviews(4, 6)], [0], [45, reviews(6, 9)], [45, read(30)], ...LAST);
  const tracked = track(plan, "2027-01-05");
  assert.deepEqual(tracked.days[1].tasks.map(({ type, dueCount, minutes }) => [type, dueCount, minutes]), [["reviews", 6, 9]]);
  assert.equal(tracked.past[0].movedTo, "2027-01-06");
});

test("work done later counts for the day it was done, and leaves the plan in peace", () => {
  const plan = small([45, read(30)], [45, read(45)], [45, read(45)], ...LAST);
  const done = { "2027-01-04/0": "2027-01-05", "2027-01-05/0": "2027-01-05" };
  const tracked = track(plan, "2027-01-06", { done });
  assert.equal(tracked.moved, null);
  assert.deepEqual(tracked.past.map(({ tasks, movedTo }) => [tasks, movedTo]), [[2, null], [0, "2027-01-05"]]);
  const sameDay = track(plan, "2027-01-05", { done: { "2027-01-04/0": "2027-01-05" } });
  assert.deepEqual(on(sameDay, "2027-01-05"), ["2027-01-05/0", "2027-01-04/0"], "it stays on the card of the day it was done");
});

test("the same work is never in two places, for any day and any missed days", () => {
  const { plan } = savedPlan(paid(), exam, { name: "first", today: "2026-12-21", mocksStarted: 0, plan: "first" }).record;
  for (let day = 1; day < plan.days.length - 1; day++) {
    const today = addDays("2026-12-21", day);
    // Ticks on every third day only.
    const done = Object.fromEntries(plan.days.filter(({ date }, i) => date < today && i % 3 === 0).flatMap(({ date, tasks }) => tasks.map((_, i) => [`${date}/${i}`, date])));
    const tracked = track(plan, today, { done });
    const ids = tracked.days.flatMap(({ tasks }) => tasks.map(({ id }) => id));
    assert.equal(new Set(ids).size, ids.length, today);
    assert.equal(tracked.days[0].date, today);
    for (const { date, tasks, rest } of tracked.days) {
      // Reviews that wait can add a few minutes; new work never does.
      const total = tasks.reduce((sum, { type, minutes }) => sum + (type === "reviews" ? 0 : minutes), 0);
      assert.ok(total <= plan.days.find((one) => one.date === date).minutes, `${today}: ${date} holds ${total} minutes`);
      assert.ok(!rest || tasks.length === 0, `${today}: ${date} is a rest day`);
    }
  }
});

test("the summary card's date and hours always carry their unit", async () => {
  const { dayMonth, shortHours } = await import("@/components/plan-preview/format");
  assert.equal(dayMonth("2027-01-24"), "24 Jan");
  assert.deepEqual([405, 360, 45, 825, 0].map(shortHours), ["6 h 45 min", "6 h", "45 min", "13 h 45 min", "0 min"]);
});
