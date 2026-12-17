import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { mocks, READY_LINE, SECTION_MINIMUM, setup, setupPercent } from "../src/components/see-it-work/demoSteps.ts";
import { countMet, exampleMet, leverAt, rules, switchMessage, verdictText } from "../src/data/rules.ts";

const all = (value) => rules.map(() => value);

test("the example meets every rule except the third", () => {
  assert.deepEqual(exampleMet, [true, true, false, true]);
});

test("the rules state the same numbers as section 4", () => {
  assert.ok(rules[0].text.includes(`${READY_LINE}/60`));
  assert.equal(rules[0].detail, `Mock 1: ${mocks[0].score} · Mock 2: ${mocks[1].score}`);
  assert.equal(rules[2].tag, `Setup ${setupPercent(setup.correct)}%`);
  assert.ok(rules[2].text.includes(`${SECTION_MINIMUM}%`));
  assert.equal(rules[2].detail, `Setup: ${setup.correct} of ${setup.total} · needs ${Math.ceil((setup.total * SECTION_MINIMUM) / 100)}`);
});

test("the lever moves a quarter for each rule met", () => {
  assert.deepEqual([all(false), exampleMet, all(true)].map(leverAt), [0, 0.75, 1]);
});

test("the switch names what fails", () => {
  assert.equal(switchMessage(exampleMet), "Not yet. Rule 3: Setup is under 60%.");
  assert.equal(switchMessage([false, true, false, true]), "Not yet. Rules 1 and 3 are not met.");
  assert.equal(switchMessage(all(false)), "Not yet. Rules 1, 2, 3 and 4 are not met.");
  assert.equal(switchMessage(all(true)), "Ready. All four rules are met.");
});

test("the verdict is ready only when all four rules are met", () => {
  assert.equal(verdictText(exampleMet), "3 of 4 rules met. Not yet.");
  assert.equal(verdictText(all(true)), "4 of 4 rules met. Ready.");
});

test("the counter starts at the example's count", () => {
  const css = readFileSync("src/components/rules/rules.css", "utf8");
  const start = css.match(/@property --rules-digit \{[^}]*initial-value: (\d)/)[1];
  assert.equal(Number(start), countMet(exampleMet));
});
