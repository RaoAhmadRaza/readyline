import assert from "node:assert/strict";
import { test } from "node:test";
import { tokens } from "../src/components/reading/tokens.generated.ts";
import { codeSamples, DEFAULT_SAMPLE } from "../src/data/codeSamples.ts";

for (const sample of codeSamples) {
  test(`${sample.file}: highlighted tokens match the code (if not, run assets/source/reading/highlight.mjs)`, () => {
    const text = tokens[sample.id].map((line) => line.map(([part]) => part).join("")).join("\n");
    assert.equal(text, sample.code);
  });

  test(`${sample.file}: one right answer out of four, each with a reason`, () => {
    assert.equal(sample.options.length, 4);
    assert.equal(sample.options.filter((option) => option.isCorrect).length, 1);
    assert.ok(sample.options.every((option) => option.reason));
  });

  test(`${sample.file}: one note slot per line, and notes only on lines with code`, () => {
    const lines = sample.code.split("\n");
    assert.equal(sample.notes.length, lines.length);
    sample.notes.forEach((note, i) => assert.ok(!note || lines[i].trim(), `line ${i + 1} is blank but has a note`));
  });
}

test("the right answer never sits in the same position twice", () => {
  const positions = codeSamples.map((sample) => sample.options.findIndex((option) => option.isCorrect));
  assert.equal(new Set(positions).size, codeSamples.length);
});

test("Controllers opens first, with getViewData spelled correctly", () => {
  assert.equal(codeSamples[DEFAULT_SAMPLE].id, "controllers");
  assert.match(codeSamples[DEFAULT_SAMPLE].code, /res\.getViewData\(\)/);
});
