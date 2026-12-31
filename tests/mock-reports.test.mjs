// Reports on a mock's questions: only in the learner's own mock, never in the shared list, and nothing about the answer.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

registerHooks({
  resolve: (name, context, next) => (name === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(name, context)),
});

const { mockItems } = await import("@/mocks/mock-exam/bank");
const store = await import("@/mocks/mock-exam/store");
const { questionsByRef } = await import("@/mocks/reports");
const { reasonsFor } = await import("@/components/report/logic");

const EXAM = "b2c-commerce-developer";
const refs = mockItems(EXAM).map(({ ref }) => ref);

test("a mock's questions are found for its owner, while it runs and after it, and for nobody else", () => {
  const { attempt } = store.startMock("owner", EXAM, 1, 1);
  const found = (account) => refs.filter((ref) => store.ownQuestionsByRef(account, ref).length === 1).length;
  assert.deepEqual([found("owner"), found("other")], [60, 0]);
  store.finishAttempt(attempt.id);
  assert.deepEqual([found("owner"), found("other")], [60, 0]);
  assert.deepEqual(store.ownQuestionsByRef("owner", "#B2C-9999"), []);
});

test("what is found holds no answer and no section", () => {
  store.startMock("reader", EXAM, 1, 1);
  for (const ref of refs) {
    const [question] = store.ownQuestionsByRef("reader", ref);
    assert.doesNotMatch(JSON.stringify(Object.keys(question)), /section|correct|reason/i, ref);
    for (const option of question.options) assert.ok(Object.keys(option).every((key) => ["id", "text", "isCode"].includes(key)), ref);
  }
});

test("the shared list, which the public lookup reads, has none of the mock's 60 questions", () => {
  assert.equal(refs.length, 60);
  assert.deepEqual(refs.filter((ref) => questionsByRef(ref).length > 0), []);
});

test("a running mock doesn't offer “The marked answer is wrong”; every other question does", () => {
  const reasons = (context) => reasonsFor("question", context).map(({ value }) => value);
  assert.deepEqual(reasons("mock"), ["explanation", "out_of_date", "confusing", "typo_link", "other"]);
  for (const context of ["q1", "check", "guide", "practice", undefined]) assert.equal(reasons(context).length, 6, context);
});
