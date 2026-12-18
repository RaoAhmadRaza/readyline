import assert from "node:assert/strict";
import test from "node:test";
import { question } from "../src/components/explained/explained.data.ts";
import { changelog, isNever, LIVE_STAGE, lifecycle, releases, specRows } from "../src/data/trust.ts";

const [clarified, rechecked, added] = changelog;

test("the corrected reason says the same as question 1 in section 2", () => {
  const { reason } = question.options.find(({ label }) => label === "dw.json");
  assert.equal(clarified.after, `dw.json ${reason[0].toLowerCase()}${reason.slice(1)}`);
});

test("the changelog and the release list agree about Winter ’27", () => {
  const winter = releases.find(({ name }) => rechecked.text.startsWith(name));
  assert.equal(winter.note.match(/(\d+) questions updated/)[1], rechecked.detail.match(/(\d+) updated/)[1]);
});

test("the Setup pool grows by the number of questions added", () => {
  const [from, to] = added.detail.match(/\d+/g).map(Number);
  assert.equal(to - from, Number(added.text.match(/\d+/)[0]));
});

test("every change opens to something, and only one carries a before and after", () => {
  assert.ok(changelog.every(({ after, detail }) => Boolean(after) !== Boolean(detail)));
  assert.deepEqual(changelog.filter(({ before }) => before), [clarified]);
});

test("one NEVER row, one live stage, one release in review", () => {
  assert.equal(specRows.filter(isNever).length, 1);
  assert.equal(lifecycle.filter(({ name }) => name === LIVE_STAGE).length, 1);
  assert.deepEqual(releases.map(({ state }) => state), ["done", "done", "review"]);
});
