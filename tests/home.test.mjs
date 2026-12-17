import assert from "node:assert/strict";
import test from "node:test";
import { SECTION_MINIMUM, sections, setup, setupPercent } from "../src/components/see-it-work/demoSteps.ts";
import { announce, attemptedWith, doneCount, homeDemo, toggleTask, weekDays } from "../src/data/homeDemo.ts";

const { tasks, weak } = homeDemo;

test("the weak section matches section 4: same score, and one more right answer passes", () => {
  assert.deepEqual([weak.section, weak.correct, weak.of], [setup.name, setup.correct, setup.total]);
  assert.equal(weak.pct, setupPercent(weak.correct));
  assert.ok(setupPercent(weak.needs) >= SECTION_MINIMUM && setupPercent(weak.needs - 1) < SECTION_MINIMUM);
  assert.equal(sections.filter(({ correct, total }) => correct / total < 0.6).length, 1);
});

test("only the section rule is unmet", () => {
  assert.deepEqual(homeDemo.rules.filter((rule) => !rule.met).map((rule) => rule.n), [3]);
});

test("Setup practice moves the count from 312 to 332 and back, and nothing else does", () => {
  assert.equal(attemptedWith(tasks), 312);
  const practised = toggleTask(tasks, "setup");
  assert.equal(attemptedWith(practised), 332);
  assert.equal(attemptedWith(toggleTask(practised, "setup")), 312);
  assert.equal(attemptedWith(toggleTask(tasks, "reviews")), 312);
  assert.equal(attemptedWith(toggleTask(tasks, "read")), 312);
  assert.equal(doneCount(tasks), 1);
});

test("toggling never changes the original list", () => {
  toggleTask(tasks, "setup");
  assert.equal(tasks[1].done, false);
});

test("the announcement names the task and the new count", () => {
  assert.equal(announce(toggleTask(tasks, "setup"), "setup"), "Task done: 20 Setup questions. 332 questions attempted.");
});

test("week: Monday and Tuesday rest, Wednesday to Saturday studied, Sunday still to come", () => {
  assert.equal(weekDays.map((day) => day.state[0]).join(""), "rrssssf");
  assert.deepEqual(weekDays.filter((day) => day.isToday).map((day) => day.name), ["Saturday"]);
  assert.equal(weekDays[2].tip, "Wed · 45 min");
  assert.equal(weekDays[6].tip, "Tomorrow");
});
