import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CONTEXT_RULES,
  INITIAL_STATE,
  isPageArrow,
  isValidAnswer,
  nextLabel,
  optionResult,
  reducer,
  resultLabel,
  splitInlineCode,
} from "../src/components/question/logic.ts";
import { score, validateBody } from "../src/mocks/verdict.ts";

const single = { mode: "single" };
const choose2 = { mode: "multi", choose: 2 };
const pick = (state, id, question) => reducer(state, { type: "choose", id, question });

test("single answer: picking replaces the previous pick", () => {
  const state = pick(pick(INITIAL_STATE, "a", single), "b", single);
  assert.deepEqual(state.selected, ["b"]);
});

test("multi answer: ticking toggles, and a tick past the limit is refused with a warning", () => {
  let state = pick(pick(INITIAL_STATE, "a", choose2), "b", choose2);
  assert.deepEqual(state.selected, ["a", "b"]);
  state = pick(state, "c", choose2);
  assert.deepEqual(state.selected, ["a", "b"]);
  assert.equal(state.overLimit, 1);
  state = pick(state, "a", choose2);
  assert.deepEqual(state.selected, ["b"]);
  assert.equal(state.overLimit, 0);
});

test("ruling out toggles, keeps the option selectable, and does not mutate the old state", () => {
  const before = pick(INITIAL_STATE, "a", single);
  const after = reducer(before, { type: "ruleOut", id: "a" });
  assert.deepEqual(after.ruledOut, ["a"]);
  assert.deepEqual(after.selected, ["a"]);
  assert.deepEqual(before.ruledOut, []);
  assert.deepEqual(reducer(after, { type: "ruleOut", id: "a" }).ruledOut, []);
});

test("the answer is locked while checking and after the check; a failed check unlocks it", () => {
  const checking = reducer(pick(INITIAL_STATE, "a", single), { type: "checking", dontKnow: false });
  assert.deepEqual(pick(checking, "b", single).selected, ["a"]);
  assert.deepEqual(reducer(checking, { type: "ruleOut", id: "b" }).ruledOut, []);
  const done = reducer(checking, { type: "done", result: {} });
  assert.deepEqual(pick(done, "b", single).selected, ["a"]);
  const failed = reducer(checking, { type: "failed" });
  assert.deepEqual(pick(failed, "b", single).selected, ["b"]);
});

test("'still checking' only shows while a check is running", () => {
  assert.equal(reducer(INITIAL_STATE, { type: "slow" }).isSlow, false);
  assert.equal(reducer({ ...INITIAL_STATE, phase: "checking" }, { type: "slow" }).isSlow, true);
});

test("a valid answer is exactly one option, or exactly N for Choose N", () => {
  assert.equal(isValidAnswer([], single), false);
  assert.equal(isValidAnswer(["a"], single), true);
  assert.equal(isValidAnswer(["a"], choose2), false);
  assert.equal(isValidAnswer(["a", "b"], choose2), true);
});

test("context rules: who gets I don't know, the explanation, the check, the flag and which Next label", () => {
  assert.deepEqual(CONTEXT_RULES.q1, { hasDontKnow: true, hasCheck: true, hasExplanation: true, hasFlag: false });
  assert.deepEqual(CONTEXT_RULES.check, { hasDontKnow: true, hasCheck: true, hasExplanation: true, hasFlag: false });
  assert.deepEqual(CONTEXT_RULES.guide, { hasDontKnow: false, hasCheck: true, hasExplanation: true, hasFlag: false });
  assert.deepEqual(CONTEXT_RULES.mock, { hasDontKnow: false, hasCheck: false, hasExplanation: false, hasFlag: true });
  assert.equal(nextLabel("q1"), "Take the 10-question check →");
  assert.equal(nextLabel("check"), "Next question →");
  assert.equal(nextLabel("check", true), "See my result →");
  assert.equal(nextLabel("guide"), null);
  assert.equal(nextLabel("mock"), null);
});

test("only plain left and right turn the page: up, down and the browser's own shortcuts don't", () => {
  const press = (key, held = {}) => isPageArrow({ key, altKey: false, ctrlKey: false, metaKey: false, ...held });
  assert.equal(press("ArrowLeft"), true);
  assert.equal(press("ArrowRight"), true);
  for (const key of ["ArrowUp", "ArrowDown", "1", "f"]) assert.equal(press(key), false, key);
  for (const held of ["altKey", "ctrlKey", "metaKey"]) assert.equal(press("ArrowLeft", { [held]: true }), false, held);
});

test("each option's result has a word, not only a colour", () => {
  const result = { correctOptionIds: ["b"] };
  assert.equal(optionResult("b", result, ["c"]), "correct");
  assert.equal(optionResult("c", result, ["c"]), "chosen-wrong");
  assert.equal(optionResult("a", result, ["c"]), "wrong");
  assert.equal(resultLabel("B", "BM settings", "correct", true), "B, BM settings, correct, your answer");
  assert.equal(resultLabel("C", "package.json", "chosen-wrong", true), "C, package.json, wrong, your answer");
  assert.equal(resultLabel("A", "dw.json", "wrong", false), "A, dw.json, wrong");
});

test("inline code spans are split out of text", () => {
  assert.deepEqual(splitInlineCode("not in `dw.json`, which"), [
    { text: "not in ", isCode: false },
    { text: "dw.json", isCode: true },
    { text: ", which", isCode: false },
  ]);
});

const question = { options: [{ id: "o1" }, { id: "o2" }, { id: "o3" }, { id: "o4" }], mode: "single" };
const key = { correctOptionIds: ["o2"], reasons: {}, source: {}, guide: {} };

test("mock check: verdict follows the actual selection, with letters in the shown order", () => {
  assert.equal(score(question, key, { selected: ["o3"], dontKnow: false }).verdict, "Not quite. The right answer is B.");
  const right = score(question, key, { selected: ["o2"], dontKnow: false });
  assert.equal(right.correct, true);
  assert.equal(right.verdict, "Correct.");
  const dontKnow = score(question, key, { selected: [], dontKnow: true });
  assert.equal(dontKnow.correct, false);
  assert.equal(dontKnow.verdict, "The right answer is B.");
});

test("mock check: several answers score all-or-nothing", () => {
  const multi = { ...question, mode: "multi", choose: 2 };
  const twoKey = { ...key, correctOptionIds: ["o2", "o4"] };
  assert.equal(score(multi, twoKey, { selected: ["o2", "o4"], dontKnow: false }).verdict, "Correct. B and D are both needed.");
  const half = score(multi, twoKey, { selected: ["o2", "o3"], dontKnow: false });
  assert.equal(half.correct, false);
  assert.equal(half.verdict, "Not quite. The right answers are B and D.");
});

test("mock check: bodies the card could not have sent are refused", () => {
  assert.equal(validateBody(question, { selected: ["o2"], dontKnow: false }), null);
  assert.equal(validateBody(question, { selected: [], dontKnow: true }), null);
  assert.ok(validateBody(question, null));
  assert.ok(validateBody(question, { selected: ["o9"], dontKnow: false }));
  assert.ok(validateBody(question, { selected: ["o1", "o2"], dontKnow: false }));
  assert.ok(validateBody(question, { selected: ["o2", "o2"], dontKnow: true }));
  assert.ok(validateBody(question, { selected: "o2", dontKnow: false }));
});
