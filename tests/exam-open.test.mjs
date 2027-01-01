// Exams that aren't open yet: their free parts work, and nothing else of them can be bought, planned or started.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { examPages, getExamPage, getOpenExam } = await import("@/data/exams/pages");
const { isExamOpen, openExams } = await import("@/data/exams/open");
const { products } = await import("@/data/products");
const { listView } = await import("@/components/mock-start/logic");
const { answerKeys } = await import("@/mocks/answers");
const orders = await import("@/mocks/checkout/orders");
const { mockItems } = await import("@/mocks/mock-exam/bank");
const { getMockList } = await import("@/mocks/mock-exam/list");
const { questionsByRef } = await import("@/mocks/reports");

const B2C = "b2c-commerce-developer";
const SALES = "agentforce-sales-consultant";
const learner = (id) => ({ id, email: `${id}@example.com`, plans: {}, checks: {} });
const order = (exams, totalCents) => ({ exams, country: "US", company: null, totalCents, isSample: false });

/** What the one small change does when Sales opens. */
function whenOpen(run) {
  openExams.add(SALES);
  try {
    return run();
  } finally {
    openExams.delete(SALES);
  }
}

test("every exam's question 1 can be answered: a right answer, and a reason for each option", () => {
  for (const { question1 } of examPages) {
    const entry = answerKeys[question1.id];
    assert.ok(entry, `${question1.id} has no answer key`);
    const ids = question1.options.map(({ id }) => id);
    assert.deepEqual(entry.question.options.map(({ id }) => id), ids);
    assert.deepEqual(Object.keys(entry.key.reasons).toSorted(), ids.toSorted());
    for (const reason of Object.values(entry.key.reasons)) assert.ok(reason.trim());
    assert.equal(entry.key.correctOptionIds.length, 1);
    assert.ok(ids.includes(entry.key.correctOptionIds[0]));
    assert.equal(questionsByRef(question1.ref)[0]?.id, question1.id, "it can be reported");
  }
  assert.deepEqual(answerKeys.q_sales_0001.key.correctOptionIds, ["s3"]);
});

test("an open exam has mocks, and every exam that is sold has a page", () => {
  for (const slug of openExams) assert.ok(mockItems(slug).length > 0, slug);
  for (const { slug } of products) assert.ok(getExamPage(slug), slug);
  assert.deepEqual([isExamOpen(B2C), isExamOpen(SALES), getOpenExam(SALES), getOpenExam(B2C)?.slug], [true, false, undefined, B2C]);
});

test("the server sells no exam that isn't open, alone or with another", () => {
  assert.deepEqual([orders.quoteFor([SALES], "US"), orders.quoteFor([B2C, SALES], "US")], [null, null]);
  assert.equal(orders.startOrder(learner("closed"), order([SALES], 2400)).refused, "unknown");
  assert.equal(orders.startOrder(learner("closed"), order([B2C, SALES], 4800)).refused, "unknown");
  assert.equal(whenOpen(() => orders.startOrder(learner("opened"), order([SALES], 2400)).order.status), "open");
});

test("access bought earlier stays when the exam isn't open, and ends on its day", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-02-10T12:00:00Z") });
  const account = learner("earlier");
  const { id } = whenOpen(() => orders.startOrder(account, order([SALES], 2400)).order);
  orders.settleSample(account.id, id, "paid");
  t.mock.timers.tick(3000);
  assert.deepEqual(orders.accessDates(account), { [SALES]: "2028-02-10" });
  assert.equal(orders.receiptsOf(account).length, 1);
  t.mock.timers.setTime(Date.parse("2028-02-11T12:00:00Z"));
  assert.deepEqual(orders.accessDates(account), {});
  assert.deepEqual(orders.accessDates({ ...account, id: "x", email: "ahmed@gmail.com" }), { [B2C]: "2028-01-04" });
});

test("an exam that isn't open offers no mock, with or without access", async () => {
  const list = await getMockList(learner("mocks"), getExamPage(SALES));
  for (const access of [null, { paidOn: list.today }]) {
    const { card, later } = listView({ ...list, access });
    assert.deepEqual([card, later], [{ kind: "notReady", title: "Mocks for this exam aren't ready yet." }, []]);
  }
  assert.equal(whenOpen(() => listView(list)).card.kind, "free");
  const running = { attempt: "x1", exam: { slug: B2C, name: "B2C Commerce Developer" }, n: 1, secondsLeft: 60, asOf: 0 };
  assert.equal(listView({ ...list, open: running }).card.kind, "running", "the way back to a running mock stays");
});
