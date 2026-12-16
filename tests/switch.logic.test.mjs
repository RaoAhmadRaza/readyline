import assert from "node:assert/strict";
import { test } from "node:test";
import { switchConfig } from "../src/components/hero/switch.config.ts";
import {
  ATTEMPT_TO,
  formatTimer,
  frameOpacities,
  leverClip,
  leverProgress,
  leverRotation,
  REFUSE_AT,
  serializeConfig,
} from "../src/components/hero/switch.logic.ts";

const angle = { notYet: -30, ready: 30 };

test("lever progress runs from 0 at NOT YET to 1 at READY and is clamped", () => {
  assert.equal(leverProgress(-30, angle), 0);
  assert.equal(leverProgress(0, angle), 0.5);
  assert.equal(leverProgress(30, angle), 1);
  assert.equal(leverProgress(90, angle), 1);
});

test("a keyboard or tap attempt always travels far enough to be refused", () => {
  assert.ok(leverProgress(leverRotation(ATTEMPT_TO, angle), angle) > REFUSE_AT);
});

test("Plan B frames crossfade with one frame always opaque and no leftover levers", () => {
  assert.deepEqual(frameOpacities(0), [1, 0, 0, 0, 0]);
  assert.deepEqual(frameOpacities(0.125), [1, 1, 0, 0, 0]);
  assert.deepEqual(frameOpacities(1), [0, 0, 0, 0, 1]);
  for (let p = 0; p <= 1; p += 0.01) assert.ok(Math.max(...frameOpacities(p)) === 1);
});

test("lever clip follows the front lip of the hole", () => {
  const clip = leverClip({ leverPivot: { x: 50, y: 25 }, hole: { rx: 4, ry: 5 } });
  assert.match(clip, /54\.00% 25\.00%/);
  assert.match(clip, /50\.00% 30\.00%/);
  assert.match(clip, /46\.00% 25\.00%/);
});

test("timer formats hours, minutes and seconds", () => {
  assert.equal(formatTimer(6299), "01:44:59");
  assert.equal(formatTimer(0), "00:00:00");
});

test("copied config parses back to the same values", () => {
  const json = serializeConfig(switchConfig).replace(/^.*?= /, "").replace(/;$/, "");
  assert.deepEqual(JSON.parse(json), switchConfig);
});
