// Screen 8: the plan builder (src/lib/planBuilder.ts) against the brief's reference fixture and its six rules.
import assert from "node:assert/strict";
import { test } from "node:test";
import { b2cCommerceDeveloper as exam } from "../src/data/exams/b2c-commerce-developer.ts";
import { addDays, buildPlan, reviewsByDate } from "../src/lib/planBuilder.ts";
import { PLAN_CONFIG } from "../src/lib/planConfig.ts";
import { QUESTION_BANK } from "../src/config/questionBank.ts";
import { SIZES } from "../src/components/practice-start/types.ts";

const APP = "Application development";
const DATA = "Data management using Business Manager";
const SITE = "Work with a B2C site";
// The check from the result build: App dev 13, Setup 7, Data 5, Site 0; 4 missed on 21 Dec.
const topic = (id) => ({ id, title: id, minutes: 1 });
const TOPICS = {
  [APP]: [{ id: "controllers-and-routes", title: "Controllers and routes", minutes: 1 }, ...["isml", "models", "hooks", "custom-objects", "jobs", "services", "forms"].map(topic)],
  [DATA]: ["catalogs", "imports", "search", "promotions"].map(topic),
  [SITE]: ["preferences", "toolkit", "logs"].map(topic),
  Setup: ["versions", "uploads", "roles"].map(topic),
};
const RESULT = [
  { section: APP, atRisk: 12.8 },
  { section: "Setup", atRisk: 7 },
  { section: DATA, atRisk: 14 / 3 },
  { section: SITE, atRisk: 0 },
];
const MISSED = ["a2", "a5", "a8", "a9"].map((questionId) => ({ questionId, checkedAt: "2026-12-21T09:00:00Z" }));
const WEEK = { mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 };

const build = (overrides = {}) =>
  buildPlan({
    id: "plan-1",
    exam,
    result: RESULT,
    missed: MISSED,
    examDate: "2027-01-24",
    minutes: WEEK,
    timeZone: "Asia/Karachi",
    today: "2026-12-21",
    config: PLAN_CONFIG,
    practiceQuestions: QUESTION_BANK.practice,
    topics: TOPICS,
    ...overrides,
  });

const LAST_DAYS = ["2027-01-22", "2027-01-23"];
const day = (plan, date) => plan.days.find((d) => d.date === date);
const types = (d) => d.tasks.map(({ type }) => type);
const studyDays = (plan) => plan.days.filter((d) => !d.isExam);

test("the reference fixture: 34 days, 6 h 45 a week, the image's reviews, mocks and light last day", () => {
  const plan = build();
  assert.equal(plan.daysToGo, 34);
  assert.equal(plan.weeklyMinutes, 405);
  assert.equal(plan.topSection, APP);
  assert.equal(plan.isTarget, false);
  assert.deepEqual(day(plan, "2026-12-21").tasks, [{
    type: "read",
    section: APP,
    topic: "Controllers and routes",
    href: `${exam.sections[0].guideHref}#controllers-and-routes`,
    minutes: 6,
  }, { type: "drill", section: APP, questions: 25, minutes: 39 }]);
  assert.ok(day(plan, "2026-12-21").isToday);
  assert.ok(day(plan, "2026-12-23").rest);
  // The second review is 3 days after the first.
  for (const date of ["2026-12-22", "2026-12-25"]) {
    assert.deepEqual(day(plan, date).tasks[0], { type: "reviews", dueCount: 4, minutes: 6 });
    assert.ok(day(plan, date).tasks.length > 1);
  }
  assert.deepEqual(plan.mocks, [
    { n: 1, date: "2027-01-10" },
    { n: 2, date: "2027-01-16" },
    { n: 3, date: "2027-01-17" },
  ]);
  for (const date of LAST_DAYS) assert.deepEqual(types(day(plan, date)), ["reviews"], date);
  assert.ok(day(plan, "2027-01-24").isExam);
  assert.deepEqual(plan.weekSummaries.map(({ week }) => week), [2, 3, 4, 5]);
  assert.equal(plan.weekSummaries[0].label, `${APP} and ${DATA} · 6 h 45 · reviews on 1 day`);
  assert.match(plan.weekSummaries[1].label, /Mock 1 on Sun 10 Jan$/);
  assert.match(plan.weekSummaries[2].label, /Mock 2 on Sat 16 Jan · Mock 3 on Sun 17 Jan$/);
  assert.equal(plan.weekSummaries[3].label, "Light review · Fri 22 Jan and Sat 23 Jan reviews only · Exam on Sun 24 Jan");
  assert.equal(plan.timeShort, undefined);
  assert.equal(plan.mockShortfall, undefined);
});

test("weak sections first: the riskiest section gets the most time and every section appears", () => {
  const plan = build();
  const bySection = new Map();
  for (const task of plan.days.flatMap(({ tasks }) => tasks)) {
    if (task.section) bySection.set(task.section, (bySection.get(task.section) ?? 0) + task.minutes);
  }
  const ranked = [...bySection].toSorted((a, b) => b[1] - a[1]).map(([name]) => name);
  assert.equal(ranked[0], APP);
  assert.deepEqual(new Set(bySection.keys()), new Set(exam.sections.map(({ name }) => name)));
  assert.ok(bySection.get("Setup") > bySection.get(SITE));
});

test("drills ask minutes ÷ 1.5 questions, rounded to 5, and days hold work in one or two sections", () => {
  const plan = build();
  for (const task of plan.days.flatMap(({ tasks }) => tasks).filter(({ type }) => type === "drill")) {
    assert.equal(task.questions % 5, 0);
    assert.ok(task.questions <= SIZES.at(-1), "a set that screen 18 can start");
    assert.ok(Math.abs(task.questions - task.minutes / 1.5) <= 2.5, `${task.questions} q for ${task.minutes} min`);
  }
  for (const d of plan.days) assert.ok(d.tasks.filter(({ type }) => type !== "read").length <= 2, d.date);
});

test("rest days are never scheduled", () => {
  for (const minutes of [WEEK, { ...WEEK, mon: 0, sat: 0 }, { mon: 0, tue: 120, wed: 0, thu: 120, fri: 0, sat: 0, sun: 0 }]) {
    const plan = build({ minutes });
    for (const d of studyDays(plan).filter((d) => d.minutes === 0)) {
      assert.ok(d.rest, d.date);
      assert.deepEqual(d.tasks, [], d.date);
    }
  }
});

test("a review due on a rest day moves to the next study day", () => {
  // Missed on Tue 22 Dec: day 1 is Wed 23 (rest), so it moves to Thu 24; 3 days later is Sun 27, and 7 days later Sun 3 Jan.
  const plan = build({ missed: [{ questionId: "q1", checkedAt: "2026-12-22T10:00:00Z" }] });
  const reviewDates = plan.days.filter((d) => d.tasks.some(({ type }) => type === "reviews") && d.tasks[0].dueCount).map(({ date }) => date);
  assert.deepEqual(reviewDates, ["2026-12-24", "2026-12-27", "2027-01-03"]);
  assert.ok(!day(plan, "2026-12-23").tasks.length);
});

test("mocks: only in the final two weeks, on days of 105 minutes or more, never in the last two days", () => {
  for (const minutes of [WEEK, { ...WEEK, sat: 0, mon: 120, wed: 120 }, { mon: 120, tue: 120, wed: 120, thu: 120, fri: 120, sat: 120, sun: 120 }]) {
    const plan = build({ minutes });
    assert.equal(plan.mocks.length, 3);
    for (const { date } of plan.mocks) {
      assert.ok(date >= addDays("2027-01-24", -14) && date < LAST_DAYS[0], date);
      assert.ok(day(plan, date).minutes >= 105, date);
      assert.ok(types(day(plan, date)).includes("mock"));
    }
  }
});

test("the last two days hold reviews only, however long they are", () => {
  const all = Object.fromEntries(Object.keys(WEEK).map((name) => [name, 120]));
  for (const plan of [build(), build({ minutes: all }), build({ minutes: all, mode: "focus" }), build({ examDate: "2026-12-23" })]) {
    const last = studyDays(plan).slice(-2).filter((d) => !d.rest);
    assert.ok(last.length > 0);
    for (const d of last) assert.deepEqual(types(d), ["reviews"], d.date);
  }
  // A rest day isn't named as a review day.
  assert.match(build({ minutes: { ...WEEK, fri: 0 } }).weekSummaries.at(-1).label, /^Light review · Sat 23 Jan reviews only · /);
});

test("the plan never asks for more new questions than the bank has, and no study day is left empty", () => {
  const all = Object.fromEntries(Object.keys(WEEK).map((name) => [name, 120]));
  const plans = [build(), build({ minutes: all }), build({ topics: {} }), build({ mode: "focus" }), build({ examDate: null }), build({ result: [], missed: [] })];
  for (const plan of plans) {
    for (const { name, weight } of exam.sections) {
      const asked = plan.days.flatMap(({ tasks }) => tasks).filter((t) => t.type === "drill" && t.section === name).reduce((sum, t) => sum + t.questions, 0);
      assert.ok(asked <= (QUESTION_BANK.practice * weight) / 100, `${name}: ${asked}`);
    }
    for (const d of studyDays(plan)) assert.ok(d.rest || d.tasks.length > 0, `${d.date} is empty`);
    for (const d of studyDays(plan)) assert.ok(d.tasks.reduce((sum, t) => sum + t.minutes, 0) <= d.minutes, `${d.date} is too long`);
  }
});

test("an exam on any weekday keeps three mocks for a learner who is free at weekends only", () => {
  for (let i = 0; i < 7; i++) {
    const examDate = addDays("2027-01-24", i);
    const plan = build({ examDate });
    assert.equal(plan.mocks.length, 3, examDate);
    for (const { date } of plan.mocks) assert.ok(date >= addDays(examDate, -16) && date < addDays(examDate, -2), `${examDate}: ${date}`);
  }
});

test("a day filled by reviews gets no practice on top", () => {
  const missed = Array.from({ length: 10 }, (_, i) => ({ questionId: `q${i}`, checkedAt: "2026-12-21T09:00:00Z" }));
  const plan = build({ missed, minutes: { ...WEEK, tue: 15 } });
  assert.deepEqual(day(plan, "2026-12-22").tasks, [{ type: "reviews", dueCount: 10, minutes: 15 }]);
});

test("no long days: no mocks, and the plan says why", () => {
  const plan = build({ minutes: { ...WEEK, sat: 60, sun: 15 } });
  assert.deepEqual(plan.mocks, []);
  assert.deepEqual(plan.mockShortfall, { needed: 3, scheduled: 0, reason: "No day has 105 minutes in the two weeks before your reviews-only days" });
});

test("time short: coverage under 85% gives the percentage and the earliest date that covers the plan", () => {
  const minutes = { mon: 15, tue: 15, wed: 15, thu: 15, fri: 15, sat: 120, sun: 120 };
  const plan = build({ minutes });
  // 34 days hold 1455 of the 1800 minutes needed.
  assert.deepEqual(plan.timeShort, { coveragePct: 81, suggestedDate: plan.timeShort.suggestedDate });
  const total = (to) => build({ minutes, examDate: to }).days.reduce((sum, d) => sum + (d.isExam ? 0 : d.minutes), 0);
  assert.ok(total(plan.timeShort.suggestedDate) >= 1800);
  assert.ok(total(addDays(plan.timeShort.suggestedDate, -1)) < 1800);
});

test("focus mode keeps the date, drills only the two riskiest sections and drops the time check", () => {
  const minutes = { mon: 15, tue: 15, wed: 15, thu: 15, fri: 15, sat: 120, sun: 120 };
  const plan = build({ minutes, mode: "focus" });
  assert.equal(plan.examDate, "2027-01-24");
  assert.equal(plan.timeShort, undefined);
  const tasks = plan.days.flatMap(({ tasks }) => tasks);
  for (const name of [DATA, SITE]) {
    assert.equal(tasks.filter((t) => t.section === name && t.type === "drill").length, 0, name);
    assert.equal(tasks.filter((t) => t.section === name && t.type === "read").length, 1, name);
  }
});

test("a section with no written topics gets no Read, and focus mode doesn't drill it instead", () => {
  const minutes = { mon: 15, tue: 15, wed: 15, thu: 15, fri: 15, sat: 120, sun: 120 };
  const tasks = build({ minutes, mode: "focus", topics: {} }).days.flatMap((d) => d.tasks);
  assert.equal(tasks.filter((t) => t.type === "read").length, 0);
  assert.equal(tasks.filter((t) => [DATA, SITE].includes(t.section)).length, 0);
  assert.ok(tasks.some((t) => t.type === "drill"));
});

test("no date: a target six weeks out, labelled as a target", () => {
  const plan = build({ examDate: null });
  assert.equal(plan.isTarget, true);
  assert.equal(plan.examDate, "2027-02-01");
  assert.equal(plan.daysToGo, 42);
  assert.match(plan.weekSummaries.at(-1).label, /Target on Mon 1 Feb$/);
});

test("an exam 7 days away or less: only the days left, ending on the exam, and no summary", () => {
  const plan = build({ examDate: "2026-12-26" });
  assert.equal(plan.days.length, 6);
  assert.ok(plan.days.at(-1).isExam);
  assert.deepEqual(plan.weekSummaries, []);
});

test("without a check the sections follow the exam's weights", () => {
  const plan = build({ result: [], missed: [] });
  assert.equal(plan.topSection, APP);
  assert.ok(plan.days.every((d) => !d.tasks.some(({ dueCount }) => dueCount)));
});

test("the week strip's spoken names follow the brief word for word", async () => {
  const { dayLabel, gatedTaskLabel, rangeLabel } = await import("../src/components/plan-preview/format.ts");
  const read = { date: "2026-12-21", minutes: 45, rest: false, isToday: true, isExam: false, tasks: [{ type: "read", topic: "Controllers and routes", minutes: 45 }] };
  assert.equal(dayLabel(read, "B2C Commerce Developer"), "Monday 21 December, today, 45 minutes: read Controllers and routes.");
  const rest = { date: "2026-12-23", minutes: 0, rest: true, isToday: false, isExam: false, tasks: [] };
  assert.equal(dayLabel(rest, "x"), "Wednesday 23 December: rest day.");
  const drill = { type: "drill", section: APP, questions: 15, minutes: 22 };
  const tue = { date: "2026-12-22", minutes: 45, rest: false, isToday: false, isExam: false, tasks: [{ type: "reviews", dueCount: 4, minutes: 6 }, drill] };
  assert.equal(dayLabel(tue, "x"), "Tuesday 22 December, 45 minutes: reviews, 4 due; drill, Application development, 15 questions.");
  assert.equal(gatedTaskLabel(drill), "Drill, Application development, 15 questions. Needs a free account.");
  assert.equal(rangeLabel([read, rest, { ...rest, date: "2026-12-27" }]), "21–27 Dec");
});

test("a guide topic takes its reading time and a quick check; practice in its section fills the rest", () => {
  const long = { [APP]: [{ id: "long", title: "long", minutes: 90 }] };
  const plans = [build(), build({ topics: long }), build({ minutes: { ...WEEK, mon: 15 } })];
  const [usual, slow, short] = plans.map((plan) => day(plan, "2026-12-21").tasks);
  assert.deepEqual(usual.map(({ type, section, minutes }) => [type, section, minutes]), [["read", APP, 1 + PLAN_CONFIG.quickCheckMinutes], ["drill", APP, 39]]);
  assert.equal(slow[0].minutes, PLAN_CONFIG.readMinutes, "never more than this");
  assert.deepEqual(short.map(({ type, minutes }) => [type, minutes]), [["read", 6], ["drill", 9]]);
  for (const d of plans.flatMap(({ days }) => days)) assert.ok(d.isExam || d.tasks.reduce((sum, { minutes }) => sum + minutes, 0) <= d.minutes, d.date);
});

test("reviews follow the 1, 3, 7 rule from the last review, also for a list that is under way", () => {
  const at = (waiting, from = "2027-01-02") => Object.fromEntries(reviewsByDate(waiting, { from, end: "2027-01-24", gaps: PLAN_CONFIG.reviewOffsets, isStudyDay: (date) => date !== "2027-01-05" }));
  assert.deepEqual(at([{ last: "2027-01-01", step: 0 }]), { "2027-01-02": 1, "2027-01-06": 1, "2027-01-13": 1 }, "Tue 5 is a rest day");
  assert.deepEqual(at([{ last: "2027-01-01", step: 1 }, { last: "2026-12-01", step: 2 }]), { "2027-01-02": 1, "2027-01-04": 1, "2027-01-11": 1 });
});
