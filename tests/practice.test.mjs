import "./helpers/resolve-ts.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const store = await import("../src/mocks/practice/store.ts");
const { practiceItems } = await import("../src/mocks/practice/bank.ts");
const { answerKeys } = await import("../src/mocks/answers.ts");
const { q1 } = await import("../src/mocks/questions.ts");
const { REVIEWS } = await import("../src/config/reviews.ts");
const { isEmpty, merge, overlay, ProgressSaver } = await import("../src/components/practice/progress.ts");
const card = await import("../src/components/question/logic.ts");

const SAMPLES = ["sample", "sample-exam", "sample-mixed", "sample-review"];
/** Everything that would give an answer away, whatever the field is called. */
const SECRETS = [
  /correct|reasons|verdict|trap|deciding|easyToMixUp|takeaway|comesBack/i,
  ...practiceItems.flatMap(({ key }) => [...Object.values(key.reasons), ...(key.trap ? [key.trap.text] : [])]).map((text) => new RegExp(text.slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))),
];
let learner = 0;
const newLearner = () => `practice-${++learner}`;
const open = (id = "sample", account = newLearner()) => ({ account, set: store.getSet(id, account) });
const right = (n, set) => ({ n, selected: set.items[n - 1].key.correctOptionIds, dontKnow: false });

// ---------------------------------------------------------------- Before checking

test("before checking, no sample set or question carries anything about its answer", () => {
  for (const id of SAMPLES) {
    const { set, account } = open(id);
    const sent = [store.toSession(set, account), ...set.items.map((_, i) => store.questionAt(set, i + 1))];
    for (const body of sent) for (const secret of SECRETS) assert.doesNotMatch(JSON.stringify(body), secret, id);
  }
});

test("earlier answers to a repeated question don't give it away", () => {
  const { set, account } = open();
  assert.equal(set.items[2].question.id, set.items[6].question.id, "questions 3 and 7 are the same sample");
  assert.deepEqual(store.toSession(set, account).answers, {});
});

test("the set opens on the cartridge path question, 7 of 20", () => {
  const { set, account } = open();
  const session = store.toSession(set, account);
  assert.deepEqual([session.name, session.current, session.total, session.isMixed], ["Application development", 7, 20, false]);
  assert.equal(store.questionAt(set, 7).question.ref, "#B2C-0142");
  assert.deepEqual([8, 9, 10].map((n) => store.questionAt(set, n).question.ref), ["#B2C-0207", "#B2C-0145", "#B2C-0311"]);
  assert.equal(store.questionAt(set, 0), null);
  assert.equal(store.questionAt(set, 21), null);
});

// ---------------------------------------------------------------- After checking

test("a wrong answer brings the trap, the deciding words and when it returns", () => {
  const { set } = open();
  const result = store.answer(set, { n: 7, selected: ["o3"], dontKnow: false });
  assert.equal(result.verdict, "Not quite. The right answer is B.");
  assert.equal(result.trap.optionId, "o1");
  assert.equal(result.decidingWords, "cartridge path");
  assert.equal(result.comesBackInDays, REVIEWS.wrongResetsTo);
});

test("a right answer doesn't come back; I don't know does", () => {
  const first = store.answer(open().set, { n: 7, selected: ["o2"], dontKnow: false });
  assert.deepEqual([first.verdict, "comesBackInDays" in first], ["Correct.", false]);
  const second = store.answer(open().set, { n: 7, selected: [], dontKnow: true });
  assert.deepEqual([second.verdict, second.comesBackInDays], ["The right answer is B.", 1]);
});

test("the first answer the server gets counts", () => {
  const { set } = open();
  store.answer(set, { n: 7, selected: ["o3"], dontKnow: false });
  const again = store.answer(set, { n: 7, selected: ["o2"], dontKnow: false });
  assert.deepEqual([again.selected, again.correct], [["o3"], false]);
});

test("closing after checking opens the same question, still checked", () => {
  const { set, account } = open();
  store.answer(set, { n: 7, selected: ["o3"], dontKnow: false });
  const session = store.toSession(store.getSet("sample", account), account);
  assert.deepEqual([session.current, session.checked.selected, session.checked.result.correct], [7, ["o3"], false]);
});

// ---------------------------------------------------------------- The questions

test("deciding words are an exact part of the question, and a trap is a wrong option", () => {
  for (const { question, key } of practiceItems) {
    if (key.decidingWords) assert.ok(card.splitAt(question.text, key.decidingWords), question.ref);
    if (!key.trap) continue;
    assert.ok(question.options.some(({ id }) => id === key.trap.optionId), question.ref);
    assert.ok(!key.correctOptionIds.includes(key.trap.optionId), question.ref);
  }
});

test("every option has a reason, and the story is about 80 words at most with D right", () => {
  for (const { question, key } of practiceItems) for (const { id } of question.options) assert.ok(key.reasons[id], `${question.ref} ${id}`);
  const story = practiceItems.find(({ question }) => question.ref === "#B2C-0145");
  assert.ok(story.question.text.split(/\s+/).length <= 85);
  assert.equal(story.question.options.findIndex(({ id }) => id === story.key.correctOptionIds[0]), 3);
});

test("the right answers don't all sit in one place", () => {
  const single = practiceItems.filter(({ question }) => question.mode === "single");
  const places = single.map(({ question, key }) => question.options.findIndex(({ id }) => id === key.correctOptionIds[0]));
  assert.equal(new Set(places).size, single.length);
});

test("the cartridge path question has no “Easy to mix up” in practice; question 1 keeps it, and gets no trap", () => {
  assert.equal(practiceItems[0].key.easyToMixUp, undefined);
  const { key } = answerKeys[q1.id];
  assert.ok(key.easyToMixUp);
  assert.deepEqual([key.trap, key.decidingWords], [undefined, undefined]);
});

// ---------------------------------------------------------------- Exam style

test("exam style gives no result, keeps changed answers, and can finish with blanks", () => {
  const { set, account } = open("sample-exam");
  store.saveProgress(set, account, { answers: { 7: ["o3"] }, current: 8 });
  store.saveProgress(set, account, { answers: { 7: ["o1"] }, current: 7 });
  const session = store.toSession(set, account);
  assert.deepEqual([session.answers[7], session.current, session.checked], [["o1"], 7, null]);
  for (const secret of SECRETS) assert.doesNotMatch(JSON.stringify(session), secret);
  assert.equal(store.finishSet(set), true);
  store.saveProgress(set, account, { answers: { 7: ["o2"] } });
  assert.deepEqual(set.given[7].selected, ["o1"], "nothing changes after the end");
  assert.equal(store.toSession(set, account).doneUrl, "/exams/b2c-commerce-developer/practice/sample-exam/done");
  assert.equal(store.rightCount(set), 6);
});

// ---------------------------------------------------------------- Saving

test("practice can't skip an open question or finish early", () => {
  const { set, account } = open();
  store.saveProgress(set, account, { current: 12 });
  assert.equal(set.current, 7);
  assert.equal(store.finishSet(set), false);
  for (let n = 7; n <= 20; n++) store.answer(set, right(n, set));
  store.saveProgress(set, account, { current: 12 });
  assert.equal(set.current, 12);
  assert.equal(store.finishSet(set), true);
});

test("flags belong to the set, saved questions to the learner, and other learners see neither", () => {
  const account = newLearner();
  const first = store.getSet("sample", account);
  store.saveProgress(first, account, { flags: { 7: true }, saves: { [q1.id]: true } });
  const second = store.toSession(store.getSet("sample-2", account), account);
  assert.deepEqual([store.toSession(first, account).flagged, second.flagged, second.saved], [[7], [], [q1.id]]);
  const other = open();
  const session = store.toSession(other.set, other.account);
  assert.deepEqual([session.flagged, session.saved], [[], []]);
  store.saveProgress(first, account, { flags: { 7: false }, saves: { [q1.id]: false } });
  assert.deepEqual([store.toSession(first, account).flagged, store.toSession(first, account).saved], [[], []]);
});

test("a save that the page couldn't have sent is refused", () => {
  const { set } = open();
  const exam = open("sample-exam").set;
  for (const body of [{ current: 0 }, { current: 21 }, { current: "7" }, { flags: { 99: true } }, { flags: { 7: "yes" } }, { flags: [] }, { saves: { nope: true } }, { answers: { 7: ["o1"] } }]) {
    assert.equal(store.parseProgress(set, body), null, JSON.stringify(body));
  }
  for (const answers of [{ 7: ["o1", "o2"] }, { 7: ["zz"] }, { 7: "o1" }, { 8: ["m1", "m1"] }]) assert.equal(store.parseProgress(exam, { answers }), null, JSON.stringify(answers));
  assert.ok(store.parseProgress(exam, { answers: { 7: [], 8: ["m1"] } }), "a blank and a half-finished Choose 2 are kept");
});

test("unknown sets don't exist, and none do in production", () => {
  for (const id of ["nope", "sample-x", "sample-exam-", "../sample"]) assert.equal(store.getSet(id, newLearner()), null, id);
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  assert.equal(store.getSet("sample", newLearner()), null);
  process.env.NODE_ENV = before ?? "";
});

test("reviews come from several sections and say how long ago", () => {
  const { set, account } = open("sample-review");
  const session = store.toSession(set, account);
  assert.deepEqual([session.name, session.isMixed, session.total], ["Reviews", true, 6]);
  assert.equal(store.questionAt(set, 3).reviewDays, 3);
  assert.ok(set.items.every((_, i) => REVIEWS.intervals.includes(store.questionAt(set, i + 1).reviewDays)));
});

// ---------------------------------------------------------------- This device

test("changes merge, the newest wins, and they show on top of the server's copy", () => {
  const merged = merge({ current: 7, flags: { 7: true }, answers: { 7: ["a"] } }, { flags: { 7: false, 8: true }, answers: { 7: ["b"] } });
  assert.deepEqual([merged.current, merged.flags, merged.answers], [7, { 7: false, 8: true }, { 7: ["b"] }]);
  assert.ok(isEmpty({}) && isEmpty(merge({}, {})));
  assert.ok(!isEmpty({ flags: { 7: false } }), "taking a flag off is a change too");
  const session = { current: 7, checked: { selected: ["a"] }, flagged: [3], saved: ["x"], answers: { 1: ["a"] } };
  const shown = overlay(session, { current: 8, flags: { 3: false, 8: true }, saves: { y: true }, answers: { 7: ["b"] } });
  assert.deepEqual(shown, { current: 8, checked: null, flagged: [8], saved: ["x", "y"], answers: { 1: ["a"], 7: ["b"] } });
  assert.deepEqual(overlay(session, {}), session);
});

const fail = (status) => Promise.reject(Object.assign(new Error("no"), { status }));

test("a failed save loses nothing, and a change made meanwhile is sent too", async () => {
  const sent = [];
  let answers = [() => fail(500), () => Promise.resolve(), () => Promise.resolve()];
  const saver = new ProgressSaver({ send: (changes) => (sent.push(changes), answers.shift()()), isOffline: () => false, onUpdate: () => {} });
  saver.add({ flags: { 7: true } });
  await assert.rejects(saver.drain());
  assert.deepEqual(saver.unsent.flags, { 7: true });
  const draining = saver.drain();
  saver.add({ flags: { 7: false }, current: 8 });
  assert.deepEqual([saver.unsent.flags, saver.unsent.current], [{ 7: false }, 8], "what is on its way still counts as unsent");
  await draining;
  assert.ok(isEmpty(saver.unsent));
  assert.deepEqual([sent.length, sent[2].current, sent[2].flags], [3, 8, { 7: false }]);
  saver.stop();
});

test("the learner is told after three failures online, never while offline; a refused save isn't repeated", async () => {
  let isOffline = true;
  let status = 500;
  const saver = new ProgressSaver({ send: () => fail(status), isOffline: () => isOffline, onUpdate: () => {} }, { current: 8 });
  for (let i = 0; i < 4; i++) await assert.rejects(saver.drain());
  isOffline = false;
  assert.equal(saver.isInTrouble, false);
  for (let i = 0; i < 3; i++) await assert.rejects(saver.drain());
  assert.equal(saver.isInTrouble, true);
  status = 400;
  await saver.drain();
  assert.ok(isEmpty(saver.unsent));
  saver.stop();
});

// ---------------------------------------------------------------- Words

test("wording for days, the last question and the trap", () => {
  assert.equal(card.comesBackLine(1), "This comes back tomorrow.");
  assert.equal(card.comesBackLine(3), "This comes back in 3 days.");
  assert.equal(card.reviewLabel(1), "Review · 1 day later");
  assert.equal(card.reviewLabel(3), "Review · 3 days later");
  assert.deepEqual([card.nextLabel("practice"), card.nextLabel("practice", true)], ["Next question →", "Finish set →"]);
  assert.equal(card.resultLabel("A", "dw.json", "wrong", false, true), "A, dw.json, wrong, trap");
  assert.equal(card.splitAt("one two", "three"), null);
});
