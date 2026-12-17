import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { rules } from "../src/data/rules.ts";

const read = (path) => readFileSync(`src/components/${path}`, "utf8");
const constant = (text, name) => Number(text.match(new RegExp(`const ${name} = ([\\d.]+)`))[1]);

// The CSS reserves each pin's scroll distance before the script runs. If the two differ, a reload lands in the wrong section.
test("the reserved space equals the pinned scroll distance", () => {
  const perBeat = constant(read("rules/motion/story.ts"), "SCREENS_PER_BEAT");
  const perStep = constant(read("see-it-work/motion/modes.ts"), "SCROLL_PER_STEP");
  const steps = read("see-it-work/see-it-work.css").match(/96 \* var\(--u\) \+ (\d+)svh/)[1];
  const beats = read("rules/rules.css").match(/100svh \+ (\d+)svh/)[1];
  assert.equal(Number(beats), Math.round(perBeat * (rules.length + 1) * 100));
  assert.equal(Number(steps), Math.round(perStep * 6 * 100));
  const [narrow, wide] = read("home/motion/story.ts").match(/WIDE \? ([\d.]+) : ([\d.]+)/).slice(1).map(Number);
  const reserved = [...read("home/home.css").matchAll(/100svh \+ (\d+)svh/g)].map(([, share]) => Number(share));
  assert.deepEqual(reserved, [wide * 100, narrow * 100]);
});
