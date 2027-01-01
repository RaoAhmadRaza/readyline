// Screen 28: what it costs, one order at a time, access only after the payment is confirmed, and nobody else's receipt.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { accessUntil, checkoutPath, fullDate, inWords, money, NO_COMPANY, paidFor, readCompany, REFUND_LINE, WHAT_YOU_GET } = await import("@/components/checkout/logic");
const { products } = await import("@/data/products");
const { openExams } = await import("@/data/exams/open");
const { nextPath } = await import("@/lib/nextPath");
const orders = await import("@/mocks/checkout/orders");
const { nextStep } = await import("@/mocks/checkout/nextStep");
const { accountView } = await import("@/components/account/logic");
const { getExamPage } = await import("@/data/exams/pages");
const { accountFacts, requestRefund } = await import("@/mocks/account/facts");
const { finishAttempt, startMock } = await import("@/mocks/mock-exam/store");
const { menuLearner } = await import("@/mocks/learner");
const { COUNTRIES, taxFor } = await import("@/mocks/checkout/tax");
const { accessOf } = await import("@/mocks/mock-exam/list");

const ROOT = new URL("../", import.meta.url);
const B2C = "b2c-commerce-developer";
const SALES = "agentforce-sales-consultant";
// The rules for an order of two exams. tests/exam-open.test.mjs checks that one that isn't open is refused.
openExams.add(SALES);
const NOW = Date.parse("2027-02-10T12:00:00Z");
const buyer = (id, email = `${id}@example.com`) => ({ id, email, plans: {} });
const input = (rest = {}) => ({ exams: [B2C], country: "AE", company: null, totalCents: 2520, isSample: false, ...rest });
const clock = (t, now = NOW) => t.mock.timers.enable({ apis: ["Date"], now });
/** A payment that the payment company confirmed. */
function pay(t, account, rest) {
  const { order } = orders.startOrder(account, input(rest));
  orders.settleSample(account.id, order.id, "paid");
  t.mock.timers.tick(3000);
  return orders.getOrder(account.id, order.id);
}

function asProduction(run) {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    return run();
  } finally {
    if (before === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
}

// ---------------------------------------------------------------- Money, dates and words

test("money and dates are written as in the approved images", () => {
  assert.deepEqual([money(2520, "USD"), money(120, "USD"), money(0, "USD")], ["$25.20", "$1.20", "$0.00"]);
  assert.equal(fullDate("2028-01-04"), "4 January 2028");
});

test("access ends on the same day a year later, or on the month's last day", () => {
  assert.deepEqual([accessUntil("2027-01-04"), accessUntil("2028-02-29"), accessUntil("2027-01-31", 1)], ["2028-01-04", "2029-02-28", "2027-02-28"]);
});

test("the numbers and the refund rule come from the config", () => {
  assert.deepEqual(WHAT_YOU_GET, ["All practice questions", "3 full mocks", "Ready or not yet after each mock", "12 months", "Ends by itself, never renews"]);
  assert.equal(REFUND_LINE, "Full refund within 14 days if you started fewer than two mocks.");
});

test("a company needs its name, and only its name", () => {
  assert.equal(readCompany(NO_COMPANY), null);
  assert.equal(readCompany({ ...NO_COMPANY, name: "  " }), null);
  assert.equal(readCompany({ ...NO_COMPANY, taxNumber: "1" }), "name");
  assert.deepEqual(readCompany({ name: " Acme ", address: "", taxNumber: "" }), { name: "Acme", address: "", taxNumber: "" });
});

test("the login link may return to every checkout", () => {
  assert.equal(checkoutPath([B2C], "AE"), `/checkout?exam=${B2C}&country=AE`);
  for (const path of [checkoutPath([]), checkoutPath([B2C, SALES], "AE")]) assert.equal(nextPath(path), path);
  assert.deepEqual([inWords(["A"]), inWords(["A", "B"]), inWords(["A", "B", "C"])], ["A", "A and B", "A, B and C"]);
});

// ---------------------------------------------------------------- The quote

test("the sample order is $24.00 and 5% VAT: $25.20", () => {
  const { items, tax, totalCents } = orders.quoteFor([B2C], "AE");
  assert.deepEqual([items[0].cents, tax, totalCents], [2400, { name: "VAT 5%", cents: 120 }, 2520]);
});

test("every country gives whole cents, and an unknown exam or country gives nothing", () => {
  for (const { code } of COUNTRIES) {
    const { items, tax, totalCents } = orders.quoteFor([B2C, SALES], code);
    assert.ok(Number.isInteger(tax.cents));
    assert.equal(totalCents, items[0].cents + items[1].cents + tax.cents);
  }
  assert.deepEqual([orders.quoteFor([B2C], "XX"), orders.quoteFor(["nope"], "AE"), orders.quoteFor([B2C, "nope"], "AE"), orders.quoteFor([], "AE"), taxFor("", 1)], [null, null, null, null, null]);
});

// ---------------------------------------------------------------- One order, and access only once it is confirmed

test("pressing Pay twice changes the one order there is", () => {
  const account = buyer("twice");
  const [one, two] = [orders.startOrder(account, input()), orders.startOrder(account, input({ country: "US", totalCents: 2400 }))];
  assert.equal(one.order.id, two.order.id);
  assert.equal(orders.getOrder(account.id, one.order.id).quote.totalCents, 2400);
});

test("access opens only when the payment is confirmed, never when the learner comes back", (t) => {
  clock(t);
  const account = buyer("waits");
  const { order } = orders.startOrder(account, input());
  assert.equal(accessOf(account, B2C), null, "open");
  orders.settleSample(account.id, order.id, "late");
  t.mock.timers.tick(44_000);
  assert.equal(orders.getOrder(account.id, order.id).status, "confirming");
  assert.equal(accessOf(account, B2C), null, "confirming");
  assert.equal(orders.confirmingOrder(account.id).id, order.id);
  assert.equal(orders.startOrder(account, input()).refused, "confirming", "no second payment meanwhile");
  t.mock.timers.tick(1000);
  assert.deepEqual(accessOf(account, B2C), { paidOn: "2027-02-10" });
  assert.equal(accessOf(account, SALES), null, "only the exam that was bought");
  assert.equal(orders.confirmingOrder(account.id), null);
});

test("access ends after 12 months, and then it can be bought again", (t) => {
  clock(t);
  const account = buyer("year");
  pay(t, account);
  assert.equal(orders.startOrder(account, input()).refused, "owned");
  assert.equal(orders.startOrder(account, input({ exams: [B2C, SALES] })).refused, "owned");
  t.mock.timers.setTime(Date.parse("2028-02-10T12:00:00Z"));
  assert.ok(orders.boughtAccess(account, B2C), "the last day still counts");
  t.mock.timers.setTime(Date.parse("2028-02-11T12:00:00Z"));
  assert.equal(orders.boughtAccess(account, B2C), null);
  assert.ok(orders.startOrder(account, input()).order);
  assert.equal(orders.receiptsOf(account).length, 1, "the old receipt stays");
});

test("a failed payment opens nothing, and trying again uses the same order", () => {
  const account = buyer("fails");
  const { order } = orders.startOrder(account, input());
  assert.equal(orders.settleSample(account.id, order.id, "failed").status, "failed");
  assert.deepEqual([accessOf(account, B2C), orders.receiptsOf(account)], [null, []]);
  const again = orders.startOrder(account, input()).order;
  assert.deepEqual([again.id, again.status], [order.id, "open"]);
});

test("an answer from the payment company counts once", (t) => {
  clock(t);
  const account = buyer("once");
  const order = pay(t, account);
  assert.equal(orders.settleSample(account.id, order.id, "failed").status, "paid");
});

test("a changed total or an unknown exam is refused", () => {
  const account = buyer("tampers");
  assert.deepEqual([orders.startOrder(account, input({ totalCents: 1 })).refused, orders.startOrder(account, input({ totalCents: 1 })).quote.totalCents], ["total", 2520]);
  assert.equal(orders.startOrder(account, input({ exams: ["nope"] })).refused, "unknown");
  assert.equal(orders.startOrder(account, input({ country: "XX" })).refused, "unknown");
});

test("a learner who comes back without paying finds what they filled in", () => {
  const account = buyer("back");
  const company = { name: "Acme", address: "1 Road", taxNumber: "" };
  assert.equal(orders.draftFor(account.id, [B2C]), null);
  orders.startOrder(account, input({ company }));
  assert.deepEqual(orders.draftFor(account.id, [B2C]), { country: "AE", company, isTicked: true });
  assert.deepEqual([orders.draftFor(account.id, [SALES]), orders.draftFor("other", [B2C])], [null, null]);
});

// ---------------------------------------------------------------- Receipts

test("the sample learner's receipt is the approved one", () => {
  const [receipt, ...rest] = orders.receiptsOf(buyer("ahmed", "ahmed@gmail.com"));
  assert.deepEqual(rest, []);
  assert.deepEqual(receipt, {
    id: "RL-2027-0001",
    date: "2027-01-04",
    buyer: { name: "Ahmed", email: "ahmed@gmail.com", country: "AE", company: null },
    items: [{ slug: B2C, name: "B2C Commerce Developer", cents: 2400, until: "2028-01-04" }],
    tax: { name: "VAT 5%", cents: 120 },
    totalCents: 2520,
    currency: "USD",
  });
});

test("paying as the sample learner gives the same receipt, not a second one", (t) => {
  clock(t);
  const account = buyer("paid-again", "paid-again@example.com");
  const before = orders.receiptsOf(account);
  for (const time of ["first", "second"]) {
    pay(t, account, { isSample: true });
    assert.deepEqual(orders.receiptsOf(account), before, time);
  }
});

test("nobody reads another learner's order or receipt", (t) => {
  clock(t);
  const order = pay(t, buyer("mine"));
  assert.ok(orders.getReceipt(buyer("mine"), order.receipt));
  assert.deepEqual([orders.getReceipt(buyer("not-mine"), order.receipt), orders.getOrder("not-mine", order.id), orders.settleSample("not-mine", order.id, "paid")], [null, null, null]);
});

test("receipt numbers are never used twice", (t) => {
  clock(t);
  const numbers = ["n1", "n2", "n3"].map((id) => pay(t, buyer(id)).receipt);
  assert.equal(new Set([...numbers, "RL-2027-0001"]).size, 4);
  numbers.forEach((number) => assert.match(number, /^RL-2027-\d{4}$/));
});

test("after paying, the next step fits the plan", () => {
  const items = [{ slug: B2C }];
  assert.deepEqual(nextStep(buyer("none"), { items }), { href: `/start?exam=${B2C}`, label: "Set up my plan" });
  assert.deepEqual(nextStep(buyer("s", "paid-s@example.com"), { items }), { href: `/exams/${B2C}/my-plan`, label: "See my updated plan" });
  const today = new Date().toISOString().slice(0, 10);
  const plan = (date) => ({ [B2C]: { inputs: { timeZone: "UTC", noDate: true }, plan: { examDate: "2099-02-01", days: [{ date, tasks: [{ type: "mock" }] }] } } });
  assert.deepEqual(nextStep({ ...buyer("t"), plans: plan(today) }, { items }), { href: `/exams/${B2C}/mocks`, label: "Start mock 1" });
  assert.equal(nextStep({ ...buyer("l"), plans: plan("2099-01-01") }, { items }).label, "See my updated plan");
});

// ---------------------------------------------------------------- Every exam is its own product

test("what each exam cost, with its share of the tax, adds up to the total", () => {
  const receipt = { items: [{ slug: B2C, cents: 2400 }, { slug: SALES, cents: 1900 }], totalCents: 4515 };
  assert.deepEqual([paidFor(receipt, B2C), paidFor(receipt, SALES)], [2520, 1995]);
  const odd = { items: [{ slug: B2C, cents: 1000 }, { slug: SALES, cents: 1000 }], totalCents: 2101 };
  assert.equal(paidFor(odd, B2C) + paidFor(odd, SALES), 2101);
});

test("two exams in one order: both can be opened, and each has its own refund", (t) => {
  clock(t, Date.now());
  const account = { ...buyer("two"), checks: {} };
  const exam = getExamPage(B2C);
  const { receipt } = pay(t, account, { exams: [B2C, SALES], totalCents: 5040 });
  assert.deepEqual(menuLearner(account).exams.map(({ slug }) => slug).toSorted(), [SALES, B2C], "no plan yet, but both were bought");
  const refunds = () => accountView(accountFacts(account, exam, null)).refunds.map(({ exam: of, state, money: cost, isNamed }) => [of.slug, state, cost, isNamed]);
  assert.deepEqual(refunds(), [[B2C, "open", "$25.20", true], [SALES, "open", "$25.20", true]]);
  for (const number of [1, 2]) {
    const { attempt } = startMock(account.id, B2C, number, number);
    finishAttempt(attempt.id);
  }
  assert.deepEqual(refunds().map(([slug, state]) => [slug, state]), [[B2C, "closed"], [SALES, "open"]], "mocks of one exam never block the other");
  assert.equal(requestRefund(account, exam, null, { receipt, product: B2C }, ""), "closed");
  assert.equal(requestRefund(account, exam, null, { receipt, product: SALES }, ""), "requested");
  assert.deepEqual(refunds().map(([slug, state]) => [slug, state]), [[B2C, "closed"], [SALES, "requested"]]);
});

test("after paying for a second exam, the next step is a plan for that one", () => {
  const plans = { [B2C]: { inputs: { timeZone: "UTC", noDate: true }, plan: { examDate: "2099-02-01", days: [] } } };
  assert.deepEqual(nextStep({ ...buyer("second"), plans }, { items: [{ slug: SALES }] }), { href: `/start?exam=${SALES}`, label: "Set up my plan" });
});

// ---------------------------------------------------------------- Production, and what must never be here

test("in production nobody can confirm a payment, and there is no sample learner", () => {
  const account = buyer("real");
  const { order } = orders.startOrder(account, input());
  asProduction(() => {
    assert.equal(orders.settleSample(account.id, order.id, "paid"), null);
    assert.deepEqual(orders.receiptsOf(buyer("ahmed", "ahmed@gmail.com")), []);
  });
  assert.equal(orders.getOrder(account.id, order.id).status, "open");
});

test("no card form, no pressure and no typed-in price", () => {
  const folders = ["src/components/checkout", "src/app/checkout", "src/app/account/receipts"];
  const files = folders.flatMap((folder) => readdirSync(new URL(folder, ROOT), { recursive: true }).filter((name) => /\.tsx?$/.test(name)).map((name) => readFileSync(new URL(`${folder}/${name}`, ROOT), "utf8").replace(/^\s*(\/\/|\/?\*).*$|\/\*.*?\*\//gm, "")));
  const code = files.join("\n");
  assert.ok(files.length >= 10);
  assert.doesNotMatch(code, /cc-(number|csc|exp|name)|card ?number|cvc|cvv|expiry/i);
  assert.doesNotMatch(code, /only today|hurry|line-through|<del|<s>|limited/i);
  for (const { price } of products) assert.ok(!code.includes(`$${price}`), `$${price} is typed in`);
  assert.doesNotMatch(code, /defaultChecked/);
});
