import assert from "node:assert/strict";
import { test } from "node:test";
import { CORRECT_INDEX } from "../src/components/explained/explained.data.ts";
import {
  clockText,
  counts,
  initialMock,
  lookOf,
  mockReducer,
  nameOf,
  scoreOf,
  START_SECONDS,
  waveOrder,
  warningInWords,
} from "../src/components/mock/mockDemo.ts";

const run = (...actions) => actions.reduce(mockReducer, initialMock);
const numbers = (state, look) => state.squares.filter((square) => lookOf(square, state) === look).map(({ n }) => n);

test("the grid matches its own warning: 5 flagged, 3 blank, 52 answered, current 23", () => {
  assert.equal(initialMock.squares.length, 60);
  assert.deepEqual(numbers(initialMock, "flagged"), [7, 14, 23, 27, 52]);
  assert.deepEqual(numbers(initialMock, "blank"), [33, 46, 59]);
  assert.equal(numbers(initialMock, "answered").length, 52);
  assert.deepEqual(counts(initialMock), { blank: 3, flagged: 5 });
  assert.equal(initialMock.current, 23);
});

test("a submit gives 47 of 60, with every blank wrong and flagged answers mixed", () => {
  const done = run({ type: "confirm" }, { type: "submit" });
  assert.equal(scoreOf(done), 47);
  assert.equal(numbers(done, "correct").length, 47);
  assert.ok([33, 46, 59].every((n) => numbers(done, "wrong").includes(n)));
  const flagged = done.squares.filter((square) => square.isFlagged).map((square) => square.isCorrect);
  assert.ok(flagged.includes(true) && flagged.includes(false));
});

test("each stored answer agrees with its result", () => {
  initialMock.squares.forEach(({ answer, isCorrect }) => assert.equal(answer === CORRECT_INDEX, isCorrect));
});

test("the clock reads 00:21:40 at the start", () => {
  assert.equal(START_SECONDS, 1300);
  assert.equal(clockText(START_SECONDS), "00:21:40");
  assert.equal(clockText(0), "00:00:00");
});

test("go to blank and go to flagged move on and wrap round", () => {
  const blank = { type: "goToNext", kind: "blank" };
  const flagged = { type: "goToNext", kind: "flagged" };
  assert.equal(run(blank).current, 33);
  assert.equal(run(blank, blank, blank).current, 59);
  assert.equal(run(blank, blank, blank, blank).current, 33);
  assert.equal(run(flagged, flagged, flagged).current, 7);
});

test("go to blank stays put when nothing is blank", () => {
  const answer = (n) => [{ type: "open", n }, { type: "answer", index: 0 }, { type: "close" }];
  const state = run(...answer(33), ...answer(46), ...answer(59), { type: "goToNext", kind: "blank" });
  assert.equal(counts(state).blank, 0);
  assert.equal(state.current, 59);
});

test("an answer counts at once, but its square fills when the sheet closes or moves on", () => {
  const open = run({ type: "open", n: 33 }, { type: "answer", index: 2 });
  assert.equal(counts(open).blank, 2);
  assert.equal(lookOf(open.squares[32], open), "blank");
  const closed = mockReducer(open, { type: "close" });
  assert.equal(lookOf(closed.squares[32], closed), "answered");
  const next = mockReducer(open, { type: "turn", by: 1 });
  assert.equal(next.current, 34);
  assert.equal(lookOf(next.squares[32], next), "answered");
});

test("a flagged question without an answer still counts as blank", () => {
  const state = run({ type: "goTo", n: 33 }, { type: "flag" });
  assert.deepEqual(counts(state), { blank: 3, flagged: 6 });
  assert.equal(nameOf(state.squares[32], state), "flagged, blank");
  assert.deepEqual(counts(mockReducer(state, { type: "flag" })), { blank: 3, flagged: 5 });
});

test("previous and next wrap round the ends", () => {
  assert.equal(run({ type: "open", n: 60 }, { type: "turn", by: 1 }).current, 1);
  assert.equal(run({ type: "open", n: 1 }, { type: "turn", by: -1 }).current, 60);
});

test("the five minute warning shows once, when the clock passes 5:00", () => {
  const before = run({ type: "tick", timeLeft: 301 });
  assert.equal(before.isToastOpen, false);
  const at = mockReducer(before, { type: "tick", timeLeft: 300 });
  assert.equal(at.isToastOpen, true);
  const later = [{ type: "hideToast" }, { type: "tick", timeLeft: 299 }].reduce(mockReducer, at);
  assert.equal(later.isToastOpen, false);
});

test("at zero the mock submits itself, even with the sheet open", () => {
  const state = run({ type: "open", n: 33 }, { type: "tick", timeLeft: 0 });
  assert.equal(state.phase, "submitted");
  assert.equal(state.isSheetOpen, false);
  assert.match(state.notice, /Time is up/);
});

test("after a submit nothing can be changed until a reset", () => {
  const done = run({ type: "submit" });
  const tried = [{ type: "open", n: 5 }, { type: "answer", index: 0 }, { type: "flag" }, { type: "tick", timeLeft: 9 }, { type: "confirm" }].reduce(mockReducer, done);
  assert.deepEqual([tried.phase, tried.isSheetOpen, tried.timeLeft, tried.squares], [done.phase, false, done.timeLeft, done.squares]);
  const fresh = mockReducer(tried, { type: "reset" });
  assert.deepEqual(fresh, { ...initialMock, notice: fresh.notice });
});

test("the dialog's sentence follows the counts", () => {
  assert.equal(warningInWords({ blank: 3, flagged: 5 }), "You have 3 blank and 5 flagged questions.");
  assert.equal(warningInWords({ blank: 0, flagged: 1 }), "You have 0 blank and 1 flagged question.");
  assert.equal(warningInWords({ blank: 0, flagged: 0 }), "Every question is answered and none is flagged.");
});

test("the results wave runs from the top left to the bottom right for any column count", () => {
  for (const columns of [5, 10]) {
    assert.equal(waveOrder(1, columns), 0);
    assert.equal(waveOrder(60, columns), 1);
    assert.ok(waveOrder(2, columns) < waveOrder(columns + 2, columns));
  }
});

test("after a submit a square can be looked at but not opened", () => {
  const state = run({ type: "submit" }, { type: "open", n: 5 });
  assert.deepEqual([state.current, state.isSheetOpen, state.phase], [5, false, "submitted"]);
});

test("a second that has not passed changes nothing, so nothing renders again", () => {
  assert.equal(mockReducer(initialMock, { type: "tick", timeLeft: START_SECONDS }), initialMock);
});

test("moving and flagging in the sheet are announced", () => {
  assert.equal(run({ type: "open", n: 32 }, { type: "turn", by: 1 }).notice, "Question 33, blank.");
  assert.equal(run({ type: "open", n: 33 }, { type: "flag" }).notice, "Question 33, flagged, blank.");
});

test("one minute is singular", () => {
  const state = run({ type: "tick", timeLeft: 45 }, { type: "connection", to: "online" });
  assert.equal(state.notice, "Back on question 23. 1 minute left.");
});
