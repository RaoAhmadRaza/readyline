import assert from "node:assert/strict";
import { test } from "node:test";
import {
  INITIAL_RUNNER,
  clampView,
  isReadOnly,
  parseMirror,
  pauseWatch,
  readWatch,
  resumeWatch,
  runnerReducer,
  segmentState,
  startWatch,
  summaryOf,
  parsePending,
} from "../src/components/check/machine.ts";

import { answerSlots, arrangeOptions, parseSessionId, pickVersion, seededRandom, sessionIdFor, topSection } from "../src/mocks/check/logic.ts";
import { score } from "../src/mocks/verdict.ts";

const ORDER = Array.from({ length: 10 }, (_, i) => `q${i}`);
const session = (overrides = {}) => ({
  id: "chk_b2c-commerce-developer_A_00000000-0000-4000-8000-000000000000",
  exam: "b2c-commerce-developer",
  version: "A",
  guestId: "g",
  order: ORDER,
  current: 0,
  answers: {},
  status: "in_progress",
  ...overrides,
});
const question = (id) => ({ id, ref: "#X", section: "S", text: "t", mode: "single", options: [{ id: "a", text: "A" }] });
const answer = (correct = true) => ({ selected: ["a"], dontKnow: false, correct, result: {}, timeMs: 1, at: "now" });
const run = (state, ...actions) => actions.reduce(runnerReducer, state);

test("loading → answering → checking → checked → advancing → answering", () => {
  let state = run(INITIAL_RUNNER, { type: "ready", session: session(), view: 0, showStart: false });
  assert.equal(state.phase, "loading");
  state = run(state, { type: "loaded", index: 0, question: question("q0") });
  assert.equal(state.phase, "answering");
  state = run(state, { type: "check" });
  assert.equal(state.phase, "checking");
  state = run(state, { type: "checked", questionId: "q0", answer: answer() });
  assert.equal(state.phase, "checked");
  state = run(state, { type: "go", to: 1 });
  assert.equal(state.phase, "advancing");
  assert.equal(state.session.current, 1, "moving on marks question 1 answered on the progress bar");
  state = run(state, { type: "loaded", index: 1, question: question("q1") }, { type: "arrive" });
  assert.equal(state.view, 1);
  assert.equal(state.phase, "answering");
});

test("can't move on before checking, or skip past the question reached", () => {
  const ready = run(INITIAL_RUNNER, { type: "ready", session: session(), view: 0, showStart: false }, { type: "loaded", index: 0, question: question("q0") });
  assert.equal(run(ready, { type: "go", to: 1 }).phase, "answering");
  const checked = run(ready, { type: "check" }, { type: "checked", questionId: "q0", answer: answer() });
  assert.equal(run(checked, { type: "go", to: 2 }).phase, "checked");
});

test("going back keeps the question reached, and the earlier one is read-only", () => {
  const answers = { q0: answer(), q1: answer(), q2: answer(false) };
  const state = run(
    INITIAL_RUNNER,
    { type: "ready", session: session({ current: 3, answers }), view: 3, showStart: false },
    { type: "loaded", index: 1, question: question("q1") },
    { type: "go", to: 1 },
    { type: "arrive" },
  );
  assert.equal(state.view, 1);
  assert.equal(state.direction, -1);
  assert.equal(state.phase, "checked");
  assert.equal(state.session.current, 3);
  assert.equal(clampView(state.session, 7), 3, "a URL past the reached question goes back to it");
  assert.equal(clampView(state.session, Number.NaN), 3);
  assert.equal(clampView(state.session, Number(null) - 1), 3, "no ?q= at all");
  assert.equal(clampView(state.session, 0), 0);
});

test("leaving after checking, without Next: coming back opens the next unanswered question, a refresh the same one", () => {
  const open = session({ answers: { q0: answer() } });
  assert.equal(clampView(open, 1), 1, "the banner's ?q=2");
  assert.equal(clampView(open, Number(null) - 1), 1, "no ?q= at all");
  assert.equal(clampView(open, 5), 1, "never further");
  assert.equal(clampView(open, 0), 0, "a refresh while reading the explanation");

  const loaded = [0, 1].map((index) => ({ type: "loaded", index, question: question(`q${index}`) }));
  const back = run(INITIAL_RUNNER, { type: "ready", session: open, view: 1, showStart: false }, ...loaded);
  assert.equal(back.phase, "answering");
  assert.equal(back.session.current, 1, "question 1 now counts as moved on from");
  const first = run(back, { type: "go", to: 0 }, { type: "arrive" });
  assert.equal(first.phase, "checked");
  assert.equal(isReadOnly(first.session, 0), true);
  const same = run(INITIAL_RUNNER, { type: "ready", session: open, view: 0, showStart: false }, ...loaded);
  assert.equal(same.phase, "checked");
  assert.equal(isReadOnly(same.session, 0), false);

  const all = session({ current: 8, answers: Object.fromEntries(ORDER.map((id) => [id, answer()])) });
  assert.equal(clampView(all, 9), 9, "all ten answered: the tenth, with See my result");
  assert.equal(clampView(all, Number.NaN), 9);
});

test("a failed or offline check goes back to answering; finishing needs all 10", () => {
  const ready = run(INITIAL_RUNNER, { type: "ready", session: session(), view: 0, showStart: false }, { type: "loaded", index: 0, question: question("q0") });
  const offline = run(ready, { type: "check" }, { type: "waiting", isOffline: true });
  assert.equal(offline.isOffline, true);
  assert.equal(run(offline, { type: "waiting", isOffline: false }).isOffline, false, "being sent now");
  assert.equal(run(offline, { type: "checkFailed" }).phase, "answering");
  const checked = run(ready, { type: "check" }, { type: "checked", questionId: "q0", answer: answer() });
  assert.equal(run(checked, { type: "finish" }).phase, "checked");
  const all = Object.fromEntries(ORDER.map((id) => [id, answer()]));
  const last = run(
    INITIAL_RUNNER,
    { type: "ready", session: session({ current: 9, answers: all }), view: 9, showStart: false },
    { type: "loaded", index: 9, question: question("q9") },
  );
  assert.equal(run(last, { type: "finish" }).phase, "finishing");
});

test("a retake waits on its start card", () => {
  const state = run(INITIAL_RUNNER, { type: "ready", session: session(), view: 0, showStart: true });
  assert.equal(state.phase, "start");
  assert.equal(run(state, { type: "begin" }).phase, "loading");
});

test("progress segments: moved-on navy, current sky, the rest pale; never right or wrong", () => {
  const states = ORDER.map((_, i) => segmentState(session({ current: 2, answers: { q0: answer(false), q1: answer() } }), i));
  assert.deepEqual(states.slice(0, 4), ["answered", "answered", "current", "upcoming"]);
  assert.ok(states.every((name) => ["answered", "current", "upcoming"].includes(name)));
});

test("versions: A first, then B, then A again marked as a repeat", () => {
  assert.deepEqual(pickVersion([]), { version: "A" });
  assert.deepEqual(pickVersion(["A"]), { version: "B" });
  assert.deepEqual(pickVersion(["A", "B"]), { version: "A", repeatOfVersion: "A" });
  assert.deepEqual(pickVersion(["A", "B", "A"]), { version: "A", repeatOfVersion: "A" });
});

test("session ids carry the exam and version", () => {
  const id = sessionIdFor("agentforce-sales-consultant", "B", "12345678-1234-4123-8123-123456789abc");
  assert.deepEqual(parseSessionId(id), { exam: "agentforce-sales-consultant", version: "B" });
  assert.equal(parseSessionId("chk_x_C_nope"), null);
});

test("right answers spread across letters, and the order is stable per session", () => {
  const slots = answerSlots(seededRandom("s1"));
  for (const letter of [0, 1, 2, 3]) assert.ok(slots.filter((slot) => slot === letter).length >= 2, `letter ${letter} used at least twice`);
  const options = ["a", "b", "c", "d"].map((id) => ({ id, text: id }));
  const first = arrangeOptions(options, ["c"], 1, seededRandom("s1:q"));
  assert.equal(first[1].id, "c");
  assert.deepEqual(arrangeOptions(options, ["c"], 1, seededRandom("s1:q")), first);
  assert.deepEqual(new Set(first.map((option) => option.id)), new Set(["a", "b", "c", "d"]));
});

test("time on a question pauses while the tab is hidden", () => {
  let watch = startWatch(1000);
  watch = pauseWatch(watch, 4000); // 3 s seen
  watch = resumeWatch(watch, 60_000); // hidden for nearly a minute
  assert.equal(readWatch(watch, 62_000), 5000);
  assert.equal(pauseWatch(pauseWatch(watch, 63_000), 99_000).elapsed, 6000, "pausing twice changes nothing");
});

test("an answer still to be confirmed is kept with its own session, until the session holds it", () => {
  const open = session();
  const pending = { questionId: "q0", selected: ["a"], dontKnow: false, timeMs: 1200 };
  assert.deepEqual(parsePending({ ...open, pending }, open), pending);
  assert.equal(parsePending({ ...open, pending }, session({ answers: { q0: answer() } })), null, "confirmed: over");
  assert.equal(parsePending({ ...open, id: "another", pending }, open), null, "another check's answer");
  assert.equal(parsePending(open, open), null);
  for (const damaged of [{ questionId: "nope" }, { selected: "a" }, { selected: [1] }, { dontKnow: 1 }, { timeMs: null }]) {
    assert.equal(parsePending({ ...open, pending: { ...pending, ...damaged } }, open), null, JSON.stringify(damaged));
  }
});

test("stored sessions are untrusted", () => {
  assert.equal(parseMirror(null, "b2c-commerce-developer"), null);
  assert.equal(parseMirror(session({ order: ["q0"] }), "b2c-commerce-developer"), null);
  assert.equal(parseMirror(session(), "agentforce-sales-consultant"), null);
  assert.equal(parseMirror(session({ current: 10 }), "b2c-commerce-developer"), null);
  assert.ok(parseMirror(session(), "b2c-commerce-developer"));
});

test("the exam page summary and the section costing the most", () => {
  assert.deepEqual(summaryOf(session({ answers: { q0: answer() } })), { status: "in_progress", answered: 1 });
  const marks = [
    { section: "Setup", correct: false },
    { section: "Application development", correct: false },
    { section: "Setup", correct: true },
  ];
  assert.equal(topSection(marks, { Setup: 11, "Application development": 53 }), "Application development", "a tie goes to the heavier section");
  assert.equal(topSection([{ section: "Setup", correct: true }], {}), undefined);
});

test("a takeaway ends the verdict line and never leaks as a field", () => {
  const q = { id: "q", ref: "#", section: "S", text: "t", mode: "single", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }] };
  const key = { correctOptionIds: ["b"], reasons: {}, takeaway: "Shoppers see the storefront catalog.", source: {}, guide: {} };
  const right = score(q, key, { selected: ["b"], dontKnow: false });
  assert.equal(right.verdict, "Correct. Shoppers see the storefront catalog.");
  assert.equal("takeaway" in right, false);
  assert.equal(score(q, key, { selected: ["a"], dontKnow: false }).verdict, "Not quite. The right answer is B. Shoppers see the storefront catalog.");
});
