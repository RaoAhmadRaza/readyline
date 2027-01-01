import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

registerHooks({
  resolve: (name, context, next) => (name === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(name, context)),
});

const page = await import("../src/components/mock-exam/logic.ts");
const { Saver } = await import("../src/components/mock-exam/saver.ts");
const { Finished } = await import("../src/components/mock-exam/api.ts");
const rules = await import("../src/mocks/mock-exam/logic.ts");
const { mockItems, SAMPLE } = await import("../src/mocks/mock-exam/bank.ts");
const store = await import("../src/mocks/mock-exam/store.ts");
const { lint } = await import("../src/mocks/check/questionLint.ts");
const checkBank = await import("../src/mocks/check/bank.ts");
const { checkQuestions } = await import("../src/data/checks/index.ts");
const { examPages } = await import("../src/data/exams/pages.ts");
const { publicQuestions } = await import("../src/mocks/questions.ts");
const { guideAnswerKeys } = await import("../src/mocks/guideChecks.ts");
const { PLAN } = await import("../src/config/plan.ts");
const { QUESTION_BANK } = await import("../src/config/questionBank.ts");

const items = mockItems();
const ATTEMPT = "11111111-1111-4111-8111-111111111111";
const served = rules.serve(items, ATTEMPT);
const isRightId = (index, id) => rules.answerKey(items[index], served[index]).correctOptionIds.includes(id);

// ---------------------------------------------------------------- Clock

test("the clock shows minutes and seconds, never hours", () => {
  const cases = { 6300: "105:00", 9450: "157:30", 1300: "21:40", 300: "05:00", 9: "00:09", 0: "00:00" };
  for (const [seconds, text] of Object.entries(cases)) assert.equal(page.clockText(Number(seconds)), text);
  assert.equal(page.spokenClock(1300), "21 minutes 40 seconds left");
  assert.equal(page.spokenClock(61), "1 minute 1 second left");
});

test("seconds left round up and never go under 0", () => {
  assert.equal(page.secondsLeft(10_000, 9_001), 1);
  assert.equal(page.secondsLeft(10_000, 10_000), 0);
  assert.equal(page.secondsLeft(10_000, 99_000), 0);
});

test("each notice shows for one minute", () => {
  for (const seconds of [1800, 1741]) assert.equal(page.noticeAt(seconds), 30);
  for (const seconds of [300, 241]) assert.equal(page.noticeAt(seconds), 5);
  for (const seconds of [1801, 1740, 301, 240, 0]) assert.equal(page.noticeAt(seconds), null);
});

test("extra time is part of the mock's length", () => {
  const lengths = [0, 25, 50].map((extra) => page.clockText(rules.mockLengthMs(extra) / 1000));
  assert.deepEqual(lengths, [`${PLAN.mockMinutes}:00`, "131:15", "157:30"]);
});

// ---------------------------------------------------------------- Counts and the review

const sampleSession = () => store.toSession(store.newSample("learner-a"));

test("the sample opens with 57 answered, 5 flagged and 3 blank", () => {
  const session = sampleSession();
  const answered = page.answeredSet(session.needs, session.answers);
  assert.equal(session.needs.length, QUESTION_BANK.questionsPerMock);
  assert.equal(answered.size, 57);
  assert.deepEqual(page.blankOnes(60, answered), SAMPLE.blank);
  assert.deepEqual(session.flagged, SAMPLE.flagged);
  assert.equal(session.current, 23);
  assert.deepEqual(session.answers[23], ["o1"], "“A search synonym” is chosen, as in the approved image");
});

test("a question can be blank and flagged, and counts in both", () => {
  const session = store.toSession(store.newSample("learner-b", { blank: [33], flagged: [33] }));
  assert.ok(!page.answeredSet(session.needs, session.answers).has(33));
  assert.deepEqual(session.flagged, [33]);
  assert.equal(page.squareLabel(33, false, true), "Question 33, blank, flagged");
  assert.equal(page.squareLabel(7, true, true), "Question 7, answered, flagged");
  assert.equal(page.squareLabel(33, false, false), "Question 33, blank");
});

test("one of two chosen is still blank", () => {
  assert.ok(!page.isAnswered(["o1"], 2));
  assert.ok(page.isAnswered(["o1", "o2"], 2));
  assert.ok(!page.isAnswered([], 1));
  assert.ok(!page.isAnswered(undefined, 1));
});

test("the review says what is left", () => {
  const cases = [
    [3, 5, "You have 3 blank and 5 flagged questions."],
    [3, 0, "You have 3 blank questions."],
    [0, 5, "You have 5 flagged questions."],
    [0, 0, "All 60 answered."],
    [1, 0, "You have 1 blank question."],
    [0, 1, "You have 1 flagged question."],
    [3, 1, "You have 3 blank and 1 flagged question."],
  ];
  for (const [blank, flagged, text] of cases) assert.equal(page.reviewTitle(60, blank, flagged), text);
});

test("questions load nearest first, and all of them", () => {
  assert.deepEqual(page.nextToLoad(60, 23, () => false), { from: 21, count: 5 });
  assert.deepEqual(page.nextToLoad(60, 1, () => false), { from: 1, count: 5 });
  assert.deepEqual(page.nextToLoad(60, 60, () => false), { from: 56, count: 5 });
  const loaded = new Set();
  let requests = 0;
  for (let next; (next = page.nextToLoad(60, 23, (n) => loaded.has(n))); requests++) {
    assert.ok(next.count <= 10);
    for (let n = next.from; n < next.from + next.count; n++) loaded.add(n);
  }
  assert.equal(loaded.size, 60);
  assert.equal(requests, 7);
});

// ---------------------------------------------------------------- Scoring

test("submitting the sample as it is gives 47 of 60", () => {
  const attempt = store.newSample("learner-c");
  store.finishAttempt(attempt.id);
  const { result } = store.getAttempt(attempt.id, "learner-c");
  assert.equal(result.right, 47);
  assert.deepEqual(result.sections, {
    "Application development": { right: 26, of: 32 },
    "Data management using Business Manager": { right: 11, of: 14 },
    Setup: { right: 4, of: 7 },
    "Work with a B2C site": { right: 6, of: 7 },
  });
});

test("changes count up to the end, the newer one wins, and a fast device clock is cut back", () => {
  const END = 1_000;
  const apply = (changes, now = 5_000) => rules.applyChanges({ answers: {}, flags: {} }, changes, END, now).answers[1]?.value;
  assert.deepEqual(apply([{ n: 1, selected: ["o1"], at: 999 }]), ["o1"]);
  assert.deepEqual(apply([{ n: 1, selected: ["o1"], at: 1_000 }]), ["o1"], "at the end itself");
  assert.equal(apply([{ n: 1, selected: ["o1"], at: 1_001 }]), undefined);
  assert.deepEqual(apply([{ n: 1, selected: ["o1"], at: 1_001 }], 900), ["o1"], "it arrived before the end, so it was made before it");
  assert.deepEqual(apply([{ n: 1, selected: ["o2"], at: 500 }, { n: 1, selected: ["o1"], at: 400 }]), ["o2"]);
});

test("nothing is accepted after finishing, and finishing twice changes nothing", () => {
  const { id } = store.newSample("learner-d");
  store.finishAttempt(id);
  const before = store.getAttempt(id, "learner-d");
  store.saveChanges(id, [{ n: 33, selected: ["o1"], at: Date.now() }], 5);
  store.finishAttempt(id);
  assert.equal(store.getAttempt(id, "learner-d"), before);
});

test("an attempt belongs to one browser", () => {
  const { id } = store.newSample("learner-e");
  assert.equal(store.getAttempt(id, "someone-else"), null);
  assert.equal(store.getAttempt(id, null), null);
  assert.ok(store.getAttempt(id, "learner-e"));
});

test("a request the page could not have made is refused", () => {
  const multi = items.findIndex(({ choose }) => choose) + 1;
  const at = 1;
  const bad = [
    "x",
    [null],
    [{ n: 0, at }],
    [{ n: 61, at }],
    [{ n: 1.5, at }],
    [{ n: 1, at: "1" }],
    [{ n: 1, at: Infinity }],
    [{ n: 1, at, selected: ["o9"] }],
    [{ n: 1, at, selected: ["o1", "o2"] }],
    [{ n: multi, at, selected: ["o1", "o1"] }],
    [{ n: multi, at, selected: ["o1", "o2", "o3"] }],
    [{ n: 1, at, isFlagged: "yes" }],
    Array.from({ length: 61 }, () => ({ n: 1, at, isFlagged: true })),
  ];
  for (const input of bad) assert.equal(rules.parseChanges(input, served), null, JSON.stringify(input).slice(0, 80));
  assert.equal(rules.parseChanges([{ n: multi, at, selected: ["o1"] }, { n: 1, at, selected: [] }], served).length, 2);
});

// ---------------------------------------------------------------- The questions

test("60 questions in the exam's proportions", () => {
  assert.equal(items.length, QUESTION_BANK.questionsPerMock);
  assert.deepEqual(items.map(({ n }) => n), Array.from({ length: 60 }, (_, i) => i + 1));
  const count = (section) => items.filter((item) => item.section === section).length;
  assert.deepEqual(["Application development", "Data management using Business Manager", "Setup", "Work with a B2C site"].map(count), [32, 14, 7, 7]);
  assert.ok(items.every(({ draft }) => draft), "nobody has checked them yet");
  for (const item of items) assert.equal(item.options.filter(({ correct }) => correct).length, item.choose ?? 1, `question ${item.n}`);
});

const asLint = (item, options = item.options) => ({ id: item.ref, text: item.text, source: { url: "https://draft" }, options });

test("as shown, right answers are spread, not the longest, and every option has a reason", () => {
  const shown = items.map((item, i) => asLint(item, served[i].bank.map((place) => item.options[place])));
  assert.deepEqual(lint(shown), []);
});

test("no question is shared with the free check, question 1 or the study guide", () => {
  const others = [
    ...checkBank.checkExams.flatMap((exam) => ["A", "B"].flatMap((version) => checkBank.checkItems(exam, version))),
    ...publicQuestions,
    ...Object.values(guideAnswerKeys).map(({ question }) => question),
  ];
  const refs = new Set(others.map(({ ref }) => ref));
  assert.deepEqual(items.filter(({ ref }) => refs.has(ref)), []);
  assert.equal(new Set(items.map(({ ref }) => ref)).size, 60);
  for (const other of others) {
    const pair = items.map((item) => asLint(item)).concat({ ...asLint({ ref: other.ref, text: other.text, options: [] }) });
    assert.deepEqual(lint(pair).filter((problem) => problem.startsWith("near-copies")), []);
  }
});

test("no exam's question 1 comes back in its check or its mock", () => {
  const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (const { slug, question1 } of examPages) {
    const bank = [...["A", "B"].flatMap((version) => checkBank.checkItems(slug, version)), ...checkQuestions(slug), ...mockItems(slug)];
    assert.ok(bank.length >= 20, slug);
    assert.deepEqual(bank.filter(({ ref }) => ref === question1.ref).map(({ ref }) => ref), [], slug);
    assert.deepEqual(bank.filter(({ text }) => plain(text) === plain(question1.text)).map(({ ref }) => ref), [], slug);
  }
});

// ---------------------------------------------------------------- What must not leak

test("the browser gets only the listed fields", () => {
  const allowed = new Set(["id", "ref", "version", "text", "code", "mode", "choose", "options"]);
  for (const { question } of served) {
    assert.deepEqual(Object.keys(question).filter((key) => !allowed.has(key)), []);
    for (const option of question.options) assert.deepEqual(Object.keys(option).filter((key) => !["id", "text", "isCode"].includes(key)), []);
  }
  const session = sampleSession();
  const known = ["id", "exam", "number", "status", "now", "endsAt", "needs", "answers", "flagged", "current"];
  assert.deepEqual(Object.keys(session).sort(), known.sort());
});

test("option ids follow the shown position, and always choosing one of them doesn't pass", () => {
  for (const { question } of served) assert.deepEqual(question.options.map(({ id }) => id), question.options.map((_, i) => `o${i + 1}`));
  for (const attempt of [ATTEMPT, "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333"]) {
    const shown = rules.serve(items, attempt);
    for (const id of ["o1", "o2", "o3", "o4", "o5"]) {
      const right = items.filter((item, i) => rules.answerKey(item, shown[i]).correctOptionIds.includes(id)).length;
      assert.ok(right < 0.4 * items.length, `${id} is right in ${right} of 60 (${attempt})`);
    }
  }
});

test("an attempt always shows the same order, and its ids lead back to the right option", () => {
  assert.deepEqual(rules.serve(items, ATTEMPT), served);
  for (const [i, { question }] of served.entries()) {
    for (const { id, text } of question.options) {
      assert.equal(isRightId(i, id), items[i].options.find((option) => option.text === text).correct === true);
    }
  }
});

// ---------------------------------------------------------------- Saving

const tick = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function makeSaver(send, extra = {}) {
  const finished = [];
  const saver = new Saver({ send, isOffline: () => false, onFinished: (url) => finished.push(url), onUpdate: () => {}, ...extra }, [], 1);
  saver.resume();
  return { saver, finished };
}

test("a change leaves the list only when the server has it", async () => {
  const sent = [];
  let isUp = false;
  const { saver } = makeSaver(async (changes) => {
    if (!isUp) throw new Error("down");
    sent.push(changes);
  });
  saver.add({ n: 1, selected: ["o1"], at: 1 });
  saver.add({ n: 1, selected: ["o2"], at: 2 });
  saver.add({ n: 1, isFlagged: true, at: 3 });
  for (let i = 0; i < 3; i++) await saver.flush();
  assert.equal(saver.unsent.length, 2);
  assert.ok(saver.isInTrouble, "after three failures the learner is told");
  isUp = true;
  await saver.flush();
  assert.deepEqual(sent, [[{ n: 1, selected: ["o2"], at: 2 }, { n: 1, isFlagged: true, at: 3 }]]);
  assert.equal(saver.unsent.length, 0);
  assert.ok(!saver.isInTrouble);
  saver.pause();
});

test("a change made while a save is on its way goes with the next one", async () => {
  const sent = [];
  let release;
  const { saver } = makeSaver((changes) => {
    sent.push(changes);
    return new Promise((resolve) => (release = resolve));
  });
  saver.add({ n: 1, selected: ["o1"], at: 1 });
  const first = saver.flush();
  saver.add({ n: 1, selected: ["o3"], at: 2 });
  await saver.flush(); // one request at a time: this does nothing
  assert.equal(sent.length, 1);
  release();
  await first;
  assert.deepEqual(saver.unsent, [{ n: 1, selected: ["o3"], at: 2 }]);
  await tick(450);
  assert.deepEqual(sent[1], [{ n: 1, selected: ["o3"], at: 2 }]);
  release();
  saver.pause();
});

test("a mock finished elsewhere opens its result; a paused saver sends nothing", async () => {
  const { saver, finished } = makeSaver(async () => {
    throw new Finished("/result");
  });
  saver.add({ n: 1, selected: ["o1"], at: 1 });
  await saver.flush();
  assert.deepEqual(finished, ["/result"]);
  await saver.flush();
  assert.equal(finished.length, 1);
});
