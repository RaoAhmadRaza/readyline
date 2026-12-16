import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CORRECT_INDEX,
  examSections,
  formula,
  lcdText,
  pointsAtRisk,
  question,
  rankSections,
} from "../src/components/explained/explained.data.ts";

const shown = (mode) => rankSections(mode).map((section) => [section.shortName, lcdText(section, mode)]);

test("points mode ranks by exam points at risk, as in the brief's table", () => {
  assert.deepEqual(shown("points"), [
    ["App dev", "-10"],
    ["Setup", "!-4"],
    ["Data management", "!-3"],
    ["Working with a site", "!-1"],
  ]);
});

test("percent mode ranks by share missed, as in the brief's table", () => {
  assert.deepEqual(shown("percent"), [
    ["Setup", "60%"],
    ["App dev", "30%"],
    ["Data management", "20%"],
    ["Working with a site", "15%"],
  ]);
});

test("the sections add up to a full 60-question exam", () => {
  assert.equal(examSections.reduce((sum, { questions }) => sum + questions, 0), 60);
});

test("the tooltip formula shows the same points as the display", () => {
  assert.equal(formula(examSections[0]), "32 questions × 30% missed ≈ 10 points");
  assert.equal(formula(examSections[3]), "7 questions × 15% missed ≈ 1 point");
  for (const section of examSections) assert.ok(formula(section).includes(`≈ ${pointsAtRisk(section)} point`));
});

test("question 1 has one right answer and a reason for every option", () => {
  assert.equal(question.options.filter((option) => option.isCorrect).length, 1);
  assert.equal(CORRECT_INDEX, 1);
  assert.ok(question.options.every((option) => option.reason.length > 0));
});
