import assert from "node:assert/strict";
import { test } from "node:test";
import * as demo from "../src/components/see-it-work/demoSteps.ts";

const { sections, mocks, percentOf } = demo;
const sum = (values) => values.reduce((total, value) => total + value, 0);

test("section scores add up to the two mock scores, and their sizes to two mocks", () => {
  assert.equal(sum(sections.map((s) => s.correct)), sum(mocks.map((m) => m.score)));
  assert.equal(sum(sections.map((s) => s.total)), 2 * demo.MOCK_QUESTIONS);
});

test("section percentages are the ones the site states", () => {
  assert.deepEqual(sections.map((s) => percentOf(s.correct, s.total)), [81, 75, 57, 86]);
});

test("only Setup breaks rule 3, and both mocks clear the ready line", () => {
  const under = sections.filter((s) => percentOf(s.correct, s.total) < demo.SECTION_MINIMUM);
  assert.deepEqual(under.map((s) => s.id), ["setup"]);
  assert.ok(mocks.every((m) => m.score >= demo.READY_LINE));
});

test("the what-if handle only lands on scores out of 14 and turns ready at 9", () => {
  assert.deepEqual([0, 50, 57, 60, 61, 100, 140].map(demo.nearestCorrect), [7, 7, 8, 8, 9, 14, 14]);
  assert.deepEqual([7, 8, 9, 14].map(demo.setupPercent), [50, 57, 64, 100]);
  assert.deepEqual([7, 8, 9, 14].map(demo.isSetupReady), [false, false, true, true]);
});

test("the plan starts on a Wednesday, 39 days before the exam, with two rest days", () => {
  assert.equal(demo.DAYS_TO_GO, 39);
  assert.equal(demo.planDays.length, 14);
  assert.equal(demo.planDays[0].tip, "Wed 16 · Drill · App dev · 45 min");
  assert.equal(demo.planDays.filter((d) => d.isRest).length, 2);
  assert.ok(demo.planDays.every((d) => d.isRest === d.tip.endsWith("Rest") && !(d.isRest && d.hasReviews)));
});

test("points at risk are ranked highest first", () => {
  assert.deepEqual(demo.byPointsAtRisk.map((s) => s.atRisk), [10, 4, 3, 1]);
});

test("the mock grid has 3 blank and 5 flagged questions, and jumps wrap round", () => {
  const states = Array.from({ length: 60 }, (_, i) => demo.stateOf(i + 1));
  assert.equal(states.filter((s) => s === "blank").length, 3);
  assert.equal(states.filter((s) => s === "flagged").length, 5);
  assert.equal(demo.nextIn(demo.BLANK, 41), 58);
  assert.equal(demo.nextIn(demo.BLANK, 58), 23);
});

test("the clock reads hours, minutes and seconds", () => {
  assert.equal(demo.clockText(demo.SECONDS_LEFT), "01:12:40");
  assert.equal(demo.clockText(59), "00:00:59");
});
