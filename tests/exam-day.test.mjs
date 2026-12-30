// Screen 29: which face shows, its words, what is saved, and nobody else's answers.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { examDayView, examFacts, inDays, lastDays, longDate, lowest, newOutcome, nextStep, readPercent } = await import("@/components/exam-day/logic");
const { homeState } = await import("@/components/home-screen/logic");
const { emptyMinutes } = await import("@/components/plan/logic");
const { getExamPage } = await import("@/data/exams/pages");
const { EXAM_DAY_SAMPLES, examDayFacts, examDaySample, moveExamDate, saveOutcome } = await import("@/mocks/exam-day/facts");
const { homeFacts } = await import("@/mocks/home");
const { newPlan } = await import("@/mocks/planStore");

const B2C = "b2c-commerce-developer";
const exam = getExamPage(B2C);
const EXAM_DATE = "2027-01-24";
const DAY_AFTER = Date.parse("2027-01-25T09:00:00Z");
const minutes = { ...emptyMinutes(), mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 };
const inputs = (rest = {}) => ({ examDate: EXAM_DATE, noDate: false, minutes, timeZone: "UTC", ...rest });
const learner = (id, rest) => ({ id, email: `${id}@example.com`, checks: {}, plans: { [B2C]: newPlan(exam, id, inputs(rest), null, "2027-01-04") } });
const paid = (id) => ({ id, email: `paid-${id}@example.com`, checks: {}, plans: {} });
const see = (account, sample) => examDayView(examDayFacts(account, exam, sample));
const clock = (t, now = DAY_AFTER) => t.mock.timers.enable({ apis: ["Date"], now });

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

// ---------------------------------------------------------------- Faces

test("every sample opens the face it is named after", () => {
  const faces = Object.fromEntries(EXAM_DAY_SAMPLES.map((name) => [name, see(paid("faces"), name).face]));
  assert.deepEqual(faces, {
    before: "before", "not-ready": "not-ready", today: "today", after: "after", passed: "after", "not-this-time": "after",
    "not-yet": "after", "no-date": "no-date", "no-plan": "no-plan", fails: "after",
  });
});

test("the sample learner reads the numbers of the approved images", () => {
  const before = see(paid("a"), "before");
  assert.deepEqual([before.title, before.date], ["Your exam is in 7 days.", "Sunday 24 January 2027"]);
  const close = see(paid("a"), "not-ready");
  assert.deepEqual([close.line, close.date, close.practiseHref], ["Your exam is in 8 days.", "Sunday 24 January 2027", `/exams/${B2C}/practice?section=setup`]);
  const after = see(paid("a"), "not-this-time");
  assert.deepEqual([after.next.section, after.next.from, after.accessUntil], ["Setup", "mocks", "2028-01-04"]);
});

test("not ready shows in the last 14 days only, and ready learners never see it", () => {
  const facts = examDayFacts(paid("b"), exam, "not-ready");
  const on = (today, rest) => examDayView({ ...facts, today, ...rest }).face;
  assert.deepEqual([on("2027-01-09"), on("2027-01-10"), on("2027-01-23"), on(EXAM_DATE), on("2027-01-25")], ["before", "not-ready", "not-ready", "today", "after"]);
  assert.equal(on("2027-01-20", { mocks: [] }), "not-ready");
  assert.equal(on("2027-01-20", { mocks: examDayFacts(paid("b"), exam, "before").mocks }), "before");
});

test("a learner without mocks, access or a check still gets a next step", () => {
  const facts = { ...examDayFacts(paid("c"), exam, "after"), mocks: [], check: null, accessUntil: null };
  assert.deepEqual(examDayView(facts).next, { section: null, from: null, href: `/exams/${B2C}/practice` });
  assert.deepEqual(examDayView({ ...facts, check: [{ section: "Setup" }] }).next, { section: "Setup", from: "check", href: `/exams/${B2C}/practice?section=setup` });
  assert.equal(examDayView({ ...facts, mocks: examDayFacts(paid("c"), exam, "after").mocks.slice(0, 1) }).next.from, "mock");
});

// ---------------------------------------------------------------- Words

test("days and dates", () => {
  assert.deepEqual([inDays(1), inDays(13)], ["Your exam is tomorrow.", "Your exam is in 13 days."]);
  assert.equal(longDate("2027-02-07"), "Sunday 7 February 2027");
});

test("the last days come from the plan: the last two are reviews only", () => {
  const { days } = see(paid("d"), "before");
  assert.deepEqual(days.map(({ day }) => day), ["Thu 21 Jan", "Fri 22 Jan", "Sat 23 Jan", "Sun 24 Jan"]);
  assert.match(days[0].text, /^\d+ Setup questions\.$/);
  assert.deepEqual(days.slice(1).map(({ text }) => text), ["Reviews only.", "Reviews only, nothing new.", "Your exam."]);
});

test("days that have passed are gone, and every kind of task has words", () => {
  const day = (date, tasks, rest = false) => ({ date, minutes: 45, rest, isToday: false, isExam: date === EXAM_DATE, tasks });
  const plan = {
    examDate: EXAM_DATE,
    days: [
      day("2027-01-20", [{ type: "mock", n: 1, minutes: 105 }]),
      day("2027-01-21", [{ type: "reviews", dueCount: 1, minutes: 2 }, { type: "read", topic: "Cartridge paths", minutes: 20 }, { type: "mock", n: 3, minutes: 105 }]),
      day("2027-01-22", [], true),
      day("2027-01-23", [{ type: "reviews", dueCount: 4, minutes: 30 }]),
      day(EXAM_DATE, []),
    ],
  };
  assert.deepEqual(lastDays(plan, "2027-01-14").map(({ text }) => text), ["1 review. Read: Cartridge paths. Mock 3.", "A rest day.", "Reviews only, nothing new.", "Your exam."]);
  assert.deepEqual(lastDays(plan, "2027-01-23").map(({ day: name }) => name), ["Sat 23 Jan", "Sun 24 Jan"]);
});

test("the exam's numbers come from its data, and an unconfirmed one is left out", () => {
  assert.deepEqual(examFacts(exam).map(({ big, small }) => `${big} ${small}`), ["60 questions", "5 extra that don't count", "105 minutes", "65% pass mark, 39 of 60"]);
  assert.deepEqual(examFacts({ passScore: 39, facts: [{ label: "Scored questions", value: "60" }, { label: "Time", value: null }] }), [{ big: "60", small: "questions" }]);
  assert.equal(examFacts(getExamPage("agentforce-sales-consultant")).length, 4);
});

// ---------------------------------------------------------------- After the exam

test("percentages: whole numbers from 0 to 100, or nothing", () => {
  assert.deepEqual(["71", " 71 % ", "0", "100", "", "  "].map(readPercent), [71, 71, 0, 100, null, null]);
  assert.deepEqual(["101", "-1", "7.5", "abc", "1e2"].map(readPercent), [undefined, undefined, undefined, undefined, undefined]);
});

test("the result sheet decides the weakest section, even when only partly filled in", () => {
  const { next, sections } = see(paid("e"), "after");
  assert.equal(nextStep(next, sections, {}).section, "Setup");
  const typed = nextStep(next, sections, { "Application development": 48, Setup: 60 });
  assert.deepEqual([typed.section, typed.from, typed.href], ["Application development", "sheet", `/exams/${B2C}/practice?section=application-development`]);
  assert.equal(lowest(sections, { Setup: 50, "Application development": 50 }), "Application development", "a tie goes to the bigger section");
});

test("an answer is kept for this learner, this exam date and this sample only", (t) => {
  clock(t);
  const [one, two] = [learner("one"), learner("two")];
  const passed = { ...newOutcome("passed"), match: "yes" };
  assert.equal(saveOutcome(one, exam, null, EXAM_DATE, passed), "saved");
  assert.deepEqual(examDayFacts(one, exam, null).outcome, passed);
  assert.equal(examDayFacts(two, exam, null).outcome, null);
  const sample = paid("one");
  saveOutcome(sample, exam, "after", EXAM_DATE, passed);
  assert.equal(examDayFacts(sample, exam, "fails").outcome, null);
});

test("no answer before the exam, for another date, or without a date", (t) => {
  clock(t, Date.parse("2027-01-24T09:00:00Z"));
  assert.equal(saveOutcome(learner("early"), exam, null, EXAM_DATE, newOutcome("passed")), "date");
  t.mock.timers.setTime(DAY_AFTER);
  assert.equal(saveOutcome(learner("other"), exam, null, "2027-01-20", newOutcome("passed")), "date");
  assert.equal(saveOutcome(learner("none", { examDate: null, noDate: true }), exam, null, EXAM_DATE, newOutcome("passed")), "date");
  assert.equal(saveOutcome({ id: "x", email: "x@example.com", plans: {} }, exam, null, EXAM_DATE, newOutcome("passed")), "date");
});

test("consent is never given for the learner, and nothing is filled in for them", () => {
  assert.deepEqual(newOutcome("passed"), { answer: "passed", match: null, mayCount: false, sections: {} });
  assert.deepEqual(examDayFacts(paid("f"), exam, "not-this-time").outcome.sections, {});
});

test("a new date moves the plan; a date that can't be used doesn't", () => {
  const account = paid("move");
  assert.equal(moveExamDate(account, exam, "not-yet", "2027-01-25"), "past");
  assert.equal(moveExamDate(account, exam, "not-yet", "2028-03-01"), "far");
  assert.equal(moveExamDate(account, exam, "not-yet", "nonsense"), "empty");
  assert.equal(moveExamDate(account, exam, "no-plan", "2027-02-07"), "no-plan");
  assert.equal(see(account, "not-yet").face, "after");

  assert.equal(moveExamDate(account, exam, "not-yet", "2027-02-07"), "saved");
  const moved = see(account, "not-yet");
  assert.deepEqual([moved.title, moved.date, moved.days.at(-1).day], ["Your exam is in 13 days.", "Sunday 7 February 2027", "Sun 7 Feb"]);
  assert.equal(moveExamDate(account, exam, "not-yet", null), "saved");
  assert.equal(see(account, "not-yet").face, "no-date");
});

test("home asks once: not again after an answer", (t) => {
  clock(t);
  const account = learner("home");
  assert.equal(homeState(homeFacts(account, exam)), "after");
  saveOutcome(account, exam, null, EXAM_DATE, newOutcome("not-this-time"));
  assert.equal(homeState(homeFacts(account, exam)), "after-closed");
});

// ---------------------------------------------------------------- Samples and promises

test("the sample learner sees a sample; nobody does in production", () => {
  const account = paid("g");
  assert.equal(examDaySample(account, B2C, undefined), "before");
  assert.equal(examDaySample(account, B2C, undefined, true), "after", "coming from home with an answer");
  assert.equal(examDaySample(account, B2C, "today"), "today");
  assert.equal(examDaySample(learner("h"), B2C, "constructor"), null);
  assert.equal(examDaySample(account, "agentforce-sales-consultant", "today"), null);
  asProduction(() => assert.equal(examDaySample(account, B2C, "today"), null));
});

test("no certificate, screenshot or exam question is asked for or shown", () => {
  const folder = new URL("../src/components/exam-day/", import.meta.url);
  const code = readdirSync(folder).map((file) => readFileSync(new URL(file, folder), "utf8")).join("\n");
  assert.doesNotMatch(code, /certificate|badge|screenshot|type="file"|which questions|review us/i);
  assert.doesNotMatch(code, /https?:\/\/(?!www\.w3\.org)/, "links come from the exam's data");
});
