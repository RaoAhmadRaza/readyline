import assert from "node:assert/strict";
import { test } from "node:test";
import { CLICK_AT, END_SCORE, isReadyAt, leverGapAt, scoreAt, START_SCORE } from "../src/components/final/final.logic.ts";
import { switchConfig } from "../src/components/hero/switch.config.ts";
import { ATTEMPT_TO, leverRotation, REFUSE_BACK_AT } from "../src/components/hero/switch.logic.ts";
import { exampleMet, leverAt } from "../src/data/rules.ts";

const { leverAngle } = switchConfig;
const SWING = leverAngle.ready - leverAngle.notYet;

test("the lever starts where section 5 left it and ends at READY", () => {
  assert.equal(leverAngle.ready - leverGapAt(0, SWING), leverRotation(leverAt(exampleMet), leverAngle));
  assert.equal(leverGapAt(CLICK_AT, SWING), 0);
  assert.equal(leverGapAt(1, SWING), 0);
});

test("the score counts 47, 48, 49, 50 and is done before the lever moves", () => {
  const seen = Array.from({ length: 101 }, (_, i) => scoreAt(i / 100));
  assert.deepEqual([...new Set(seen)], [START_SCORE, 48, 49, END_SCORE]);
  assert.equal(scoreAt(0.55), END_SCORE);
  assert.equal(leverGapAt(0.55, SWING), leverGapAt(0, SWING));
});

test("the switch flips at the click and not before", () => {
  assert.equal(isReadyAt(CLICK_AT - 0.001), false);
  assert.equal(isReadyAt(CLICK_AT), true);
});

test("a click or key press pulls the lever far enough to be refused", () => {
  assert.ok(1 - ATTEMPT_TO <= REFUSE_BACK_AT);
});
