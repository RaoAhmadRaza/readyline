// The free check must not give answers away through option ids or their order (browser data anyone can read).
import "./helpers/resolve-ts.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

const { checkExams, checkItems, toAnswerKey, toPublic } = await import("../src/mocks/check/bank.ts");
const { answer, questionAt, reread, startSession } = await import("../src/mocks/check/store.ts");
const { checkQuestions } = await import("../src/data/checks/index.ts");

const VERSIONS = ["A", "B"];
const MOST_BY_GUESSING = 4; // of 10; an even spread over four options gives 2 or 3
const sortedIds = (options) => options.map(({ id }) => id).sort();
const banks = checkExams.flatMap((exam) => VERSIONS.map((version) => ({ name: `${exam} ${version}`, items: checkItems(exam, version) })));

test("always picking the same id by its place in the alphabet gets few right", () => {
  for (const { name, items } of banks) {
    for (let place = 0; place < 4; place++) {
      const right = items.filter((item) => {
        const ids = sortedIds(toPublic(item).options);
        const picked = Array.from({ length: item.choose ?? 1 }, (_, i) => ids[(place + i) % ids.length]).sort();
        return picked.join() === [...toAnswerKey(item).correctOptionIds].sort().join();
      }).length;
      assert.ok(right <= MOST_BY_GUESSING, `${name}: place ${place + 1} is right in ${right} of ${items.length}`);
    }
  }
});

test("a whole check answered with the lowest ids gets few right", () => {
  for (const exam of checkExams) {
    const session = startSession(exam, randomUUID(), "resume");
    const right = session.order.filter((_, i) => {
      const { id, options, choose } = questionAt(session, i);
      const selected = sortedIds(options).slice(0, choose ?? 1);
      return answer(reread(session.id), { questionId: id, selected, dontKnow: false, timeMs: 1 }).correct;
    }).length;
    assert.ok(right <= MOST_BY_GUESSING, `${exam}: ${right} of 10`);
  }
});

test("the questions the review page carries list their options in id order, not the bank's order", () => {
  for (const exam of checkExams) {
    const sent = new Map(checkQuestions(exam).map((question) => [question.id, question]));
    for (const { id } of VERSIONS.flatMap((version) => checkItems(exam, version))) {
      const ids = sent.get(id).options.map((option) => option.id);
      assert.deepEqual(ids, [...ids].sort(), id);
    }
  }
});

test("every option keeps its text, reason and answer under its own id", () => {
  for (const { items } of banks) {
    for (const item of items) {
      const { options } = toPublic(item);
      const key = toAnswerKey(item);
      assert.equal(new Set(options.map(({ id }) => id)).size, item.options.length, `${item.id}: ids are unique`);
      for (const { id, text } of options) {
        const own = item.options.find((option) => option.text === text);
        assert.equal(key.reasons[id], own.reason, `${item.id}: ${text}`);
        assert.equal(key.correctOptionIds.includes(id), own.correct === true, `${item.id}: ${text}`);
      }
    }
  }
});

test("the result lists its reasons in the order the learner saw", () => {
  const session = startSession(checkExams[0], randomUUID(), "resume");
  const { id, options, choose } = questionAt(session, 0);
  const shown = options.map((option) => option.id);
  const { result } = answer(session, { questionId: id, selected: shown.slice(0, choose ?? 1), dontKnow: false, timeMs: 1 });
  assert.deepEqual(Object.keys(result.reasons), shown);
});
