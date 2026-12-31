// Screen 20: what the end of a practice set says, its one next step, and that nothing leaks before the end.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { doneView, filterRows, SHOWS, weakTopic } = await import("@/components/practice-done/logic");
const { PRACTICE } = await import("@/config/practice");
const { getExamPage } = await import("@/data/exams/pages");
const { SAMPLE_EMAIL } = await import("@/mocks/home");
const { practiceItems } = await import("@/mocks/practice/bank");
const { doneFacts, loadDone } = await import("@/mocks/practice/done");
const store = await import("@/mocks/practice/store");

const B2C = getExamPage("b2c-commerce-developer");
let count = 0;
const learner = (email) => ({ id: `done-${++count}`, email: email ?? `done-${count}@example.com`, checks: {}, plans: {} });
const ahmed = () => learner(SAMPLE_EMAIL);

function facts(id, account = learner(), change = () => {}) {
  const set = store.getSet(id, account.id);
  change(set);
  return doneFacts(set, account, B2C);
}
const view = (...args) => doneView(facts(...args));
const answerAll = (set) => set.items.forEach(({ key }, i) => store.answer(set, { n: i + 1, selected: key.correctOptionIds, dontKnow: false }));

// ---------------------------------------------------------------- The states of the screen's file

test("14 of 20: the sentence, the score, 57% → 61%, six tomorrow, and the topic to read", () => {
  const { title, score, moved, comesBack, next, again } = view("sample-done", ahmed());
  assert.equal(title, "14 of 20. You keep missing cartridge paths.");
  assert.deepEqual(score, { right: 14, total: 20 });
  assert.deepEqual(moved, { section: "Setup", before: 57, after: 61, words: "Up 4 points." });
  assert.equal(comesBack, "6 questions come back tomorrow.");
  assert.equal(next.label, "Read: Cartridge paths");
  assert.match(next.href, /\/guide\/setup#cartridge-paths$/);
  assert.equal(again, "/exams/b2c-commerce-developer/practice?section=setup&size=20");
});

test("all right: nothing comes back, and the reviews are next", () => {
  const { title, comesBack, next } = view("sample-done-right", ahmed());
  assert.deepEqual([title, comesBack], ["20 of 20. Nothing comes back from this set.", null]);
  assert.deepEqual(next, { label: "Do 6 reviews", href: "/exams/b2c-commerce-developer/reviews" });
});

test("no topic missed twice: no topic is blamed", () => {
  const { title, comesBack } = view("sample-done-spread");
  assert.equal(title, "18 of 20. No single topic is holding you back.");
  assert.equal(comesBack, "2 questions come back tomorrow.");
});

test("a drop is said in plain words", () => {
  const { moved } = view("sample-done-drop", ahmed());
  assert.deepEqual(moved, { section: "Setup", before: 57, after: 53, words: "Down 4 points." });
});

test("stopped early: how many were answered, Continue, and no score yet", () => {
  const { title, score, moved, tooFew, next, again, rows } = view("sample", learner(), (set) => store.answer(set, { n: 7, selected: ["o3"], dontKnow: false }));
  assert.equal(title, "You answered 7 of 20.");
  assert.deepEqual([score, moved, tooFew, again], [null, null, null, null]);
  assert.deepEqual(next, { label: "Continue", href: "/exams/b2c-commerce-developer/practice/sample" });
  assert.equal(rows.length, 7);
});

test("a review session says what moved on instead of a score", () => {
  const { title, score, moved, tooFew, comesBack, again } = view("sample-done-review");
  assert.equal(title, "6 reviews done. 4 moved on, 2 come back tomorrow.");
  assert.deepEqual([score, moved, tooFew, comesBack, again], [null, null, null, null, null]);
});

test("review sessions with one kind of answer, or one question", () => {
  const base = facts("sample-done-review");
  const as = (states) => doneView({ ...base, total: states.length, rows: states.map((state, i) => ({ ...base.rows[i], state })) }).title;
  assert.equal(as(["right", "right"]), "2 reviews done. All moved on.");
  assert.equal(as(["wrong", "blank"]), "2 reviews done. All come back tomorrow.");
  assert.equal(as(["right", "wrong"]), "2 reviews done. 1 moved on, 1 comes back tomorrow.");
  assert.equal(as(["right"]), "1 review done. It moved on.");
  assert.equal(as(["unknown"]), "1 review done. It comes back tomorrow.");
});

test("too few answers to judge: no bar", () => {
  const { moved, tooFew } = view("sample-done-few");
  assert.deepEqual([moved, tooFew], [null, "Answer a few more Setup questions to see a strength."]);
});

test("enough only with this set: a strength, but nothing to compare it with", () => {
  const base = facts("sample-done");
  const strength = { section: "Setup", before: { right: 1, of: PRACTICE.minAnswersForStrength - 1 }, after: { right: 15, of: 33 } };
  assert.deepEqual(doneView({ ...base, strength }).moved, { section: "Setup", before: null, after: 45, words: "Your first strength in this section." });
  const same = { ...strength, before: { right: 5, of: 20 }, after: { right: 10, of: 40 } };
  assert.equal(doneView({ ...base, strength: same }).moved.words, "The same as before.");
});

test("a set from all sections has no single strength to show", () => {
  const { moved, tooFew, again } = view("sample-mixed", learner(), (set) => (answerAll(set), store.finishSet(set)));
  assert.deepEqual([moved, tooFew, again], [null, null, "/exams/b2c-commerce-developer/practice?size=20"]);
});

// ---------------------------------------------------------------- One next step, in this order

test("the next step: a topic, then reviews, then today's plan, then home", () => {
  const base = facts("sample-done-right", ahmed());
  const next = (change) => doneView({ ...base, ...change }).next;
  assert.equal(next({ reviewsDue: 1 }).label, "Do 1 review");
  assert.deepEqual(base.tasks.map(({ type }) => type), ["read"], "the reviews and this set are not what is left of the plan");
  assert.match(next({ reviewsDue: 0 }).label, /^Read: /);
  const drill = { type: "drill", section: "Setup", questions: 10, minutes: 15, id: "0", isDone: false };
  assert.equal(next({ reviewsDue: 0, tasks: [drill] }).label, "Practise 10 Setup questions");
  assert.equal(next({ reviewsDue: 0, tasks: [{ type: "mock", n: 2, minutes: 105, id: "0", isDone: false }] }).label, "Go to mock 2");
  assert.deepEqual(next({ reviewsDue: 0, tasks: [] }), { label: "Back to home", href: "/home" });
});

test("a review session doesn't send the learner to the reviews it just did", () => {
  assert.equal(facts("sample-done-review", ahmed()).reviewsDue, 0);
  assert.equal(facts("sample-done-right", ahmed()).reviewsDue, 6);
});

test("the topic missed most wins; of two, the one missed first", () => {
  const row = (href, state = "wrong") => ({ state, topic: { title: href, href } });
  assert.equal(weakTopic([row("a"), row("b"), row("b")])?.href, "b");
  assert.equal(weakTopic([row("a"), row("b"), row("b"), row("a")])?.href, "a");
  assert.equal(weakTopic([row("a"), row("a", "right"), row("b")]), null);
});

test("a topic's own capitals stay", () => {
  const base = facts("sample-done-few");
  const say = (title) => doneView({ ...base, rows: base.rows.slice(0, 2).map((row) => ({ ...row, state: "wrong", topic: { title, href: "x" } })) }).title;
  assert.match(say("Code versions"), /missing code versions\.$/);
  assert.match(say("ISML templates"), /missing ISML templates\.$/);
  assert.match(say("Page Designer components"), /missing Page Designer components\.$/);
});

// ---------------------------------------------------------------- The list

test("filters: all, wrong with what wasn't known, flagged and saved", () => {
  const account = learner();
  const { id } = practiceItems[1].question;
  const { rows } = facts("sample-done", account, (set) => store.saveProgress(set, account.id, { saves: { [id]: true } }));
  assert.deepEqual(SHOWS.map((show) => filterRows(rows, show).length), [20, 6, 2, 5]);
  assert.equal(rows[15].state, "unknown");
});

test("exam style: every explanation is open at the end, and a blank says so", () => {
  const { rows } = facts("sample-done-exam");
  assert.equal(rows.length, 20);
  assert.ok(rows.every(({ checked }) => Object.keys(checked.result.reasons).length > 0));
  assert.equal(rows[15].state, "blank");
  assert.match(rows[15].checked.result.verdict, /^You left this blank\. The right answer is /);
});

// ---------------------------------------------------------------- What leaves the server

const REASONS = practiceItems.flatMap(({ key }) => Object.values(key.reasons));

test("exam style gives nothing away before its end, not even which questions were right", () => {
  const sent = view("sample-exam", learner(), (set) => store.saveProgress(set, "x", { answers: { 7: ["o3"], 8: [] } }));
  assert.equal(sent.title, "You answered 7 of 20.", "a blank isn't an answer");
  assert.deepEqual([sent.rows, sent.score, sent.comesBack], [[], null, null]);
  for (const reason of REASONS) assert.ok(!JSON.stringify(sent).includes(reason));
});

test("exam style with every question answered still waits for “Finish set”", () => {
  const { isOver, rows } = facts("sample-exam", learner(), (set) => store.saveProgress(set, "x", { answers: Object.fromEntries(set.items.map(({ key }, i) => [i + 1, key.correctOptionIds])) }));
  assert.deepEqual([isOver, rows], [false, []]);
});

test("practice style, stopped early: only questions that were checked", () => {
  assert.deepEqual(facts("sample-review").rows.map(({ n }) => n), [1, 2]);
});

test("practice style with every question checked is over, also when “Finish set” never arrived", () => {
  const { isOver } = facts("sample", learner(), answerAll);
  assert.equal(isOver, true);
});

test("a finished set takes no more answers", () => {
  const account = learner();
  const set = store.getSet("sample-done", account.id);
  store.answer(set, { n: 1, selected: ["o2"], dontKnow: false });
  store.saveProgress(set, account.id, { answers: { 1: ["o2"] }, flags: { 5: true } });
  assert.equal(store.rightCount(set), 14);
  assert.equal(set.flagged.has(5), false);
});

test("the samples: unknown names don't exist, and the failing one fails once", async () => {
  assert.equal(store.getSet("sample-done-nothing", "x"), null);
  const account = learner();
  const set = store.getSet("sample-done-failed", account.id);
  await assert.rejects(loadDone(set, account, B2C));
  assert.equal((await loadDone(set, account, B2C)).total, 20);
});

test("the page uses no name of another screen", () => {
  const css = readFileSync(new URL("../src/components/practice-done/practice-done.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const names = [...css.matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name);
  assert.deepEqual(names.filter((name) => !name.startsWith("practice-done") && name !== "qc-card"), []);
});
