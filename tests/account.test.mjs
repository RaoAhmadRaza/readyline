// Screen 23: the refund rule and its reasons, what each state says, what a new date moves, a new email, and deleting it all.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { accountView } = await import("@/components/account/logic");
const { emptyMinutes } = await import("@/components/plan/logic");
const { getExamPage } = await import("@/data/exams/pages");
const { planChanges } = await import("@/lib/planChanges");
const { ACCOUNT_SAMPLES, accountFacts, accountSample, deleteEverything, requestRefund } = await import("@/mocks/account/facts");
const { changePlan, changeTimeZone, savedPlan } = await import("@/mocks/account/plan");
const { saveSettings, settingsOf } = await import("@/mocks/account/settings");
const { accountForSession, changeEmail, endEverySession, openEmailLink, openSignInLink, requestEmailChange, requestSignInLink, signInForDev, waitingEmail } = await import("@/mocks/auth");
const { attemptsOf, startMock } = await import("@/mocks/mock-exam/store");
const { newPlan } = await import("@/mocks/planStore");
const { getSet, savedOf } = await import("@/mocks/practice/store");

const B2C = "b2c-commerce-developer";
const exam = getExamPage(B2C);
const TODAY = "2027-01-14";
const minutes = { ...emptyMinutes(), mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 };
const paid = (id) => ({ id, email: `paid-${id}@example.com`, checks: {}, plans: {} });
const see = (account, sample = null) => accountView(accountFacts(account, exam, sample));
let n = 0;
/** A real login, so that its sessions and links can be followed. */
function logIn(seed = {}) {
  const email = `account-${(n += 1)}@example.com`;
  const token = signInForDev(email, { checks: {}, plans: {}, ...seed });
  return { token, email, account: accountForSession(token) };
}
const send = (account, email, now) => requestEmailChange(account, { email, origin: "http://localhost", ip: `10.0.0.${(n += 1)}` }, now);
const tokenOf = ({ link }) => new URL(link).searchParams.get("token");

test("the sample learner sees the numbers of SIGNED-IN.md", () => {
  const view = see(paid("a1"));
  assert.equal(view.exam.name, "B2C Commerce Developer");
  assert.deepEqual([view.plan.date, view.plan.studyDays, view.plan.timeZone], ["Sunday 24 January 2027", "6 days a week", "Asia/Karachi"]);
  assert.deepEqual(view.settings, { extraTime: 0, textSize: "normal", lessMovement: false });
  assert.deepEqual(view.access, [{ value: "B2C Commerce Developer", note: "Ends 4 January 2028. It does not renew." }]);
  assert.deepEqual(view.receipts, [{ id: "RL-2027-0001", date: "4 January 2027", money: "$25.20" }]);
  const [refund] = view.refunds;
  assert.deepEqual([refund.state, refund.line, refund.facts], ["open", "You can ask for a refund until 18 January.", "Bought 10 days ago. 1 mock started."]);
});

test("a refund that isn't possible says why", () => {
  const twoMocks = see(paid("a2"), "two-mocks").refunds[0];
  assert.deepEqual([twoMocks.state, twoMocks.line], ["closed", "You started 2 mocks, so a refund isn't possible."]);
  const late = see(paid("a2"), "late").refunds[0];
  assert.deepEqual([late.state, late.line], ["closed", "The 14 days ended on 18 January, so a refund isn't possible."]);
  assert.equal(see(paid("a2"), "requested").refunds[0].state, "requested");
});

test("asking for a refund checks the rule again, and asking twice changes nothing", () => {
  const account = paid("a3");
  assert.equal(requestRefund(account, exam, "two-mocks", { receipt: "RL-2027-0001", product: B2C }, ""), "closed");
  assert.equal(requestRefund(account, exam, null, { receipt: "RL-2027-9999", product: B2C }, ""), "unknown", "someone else's receipt");
  assert.equal(requestRefund(account, exam, null, { receipt: "RL-2027-0001", product: "agentforce-sales-consultant" }, ""), "unknown", "an exam that isn't on it");
  assert.equal(requestRefund(account, exam, null, { receipt: "RL-2027-0001", product: B2C }, "Not for me"), "requested");
  assert.equal(requestRefund(account, exam, null, { receipt: "RL-2027-0001", product: B2C }, ""), "requested");
  assert.equal(see(account).refunds[0].state, "requested");
  assert.equal(see(paid("a3-other")).refunds[0].state, "open", "one learner's request is only theirs");
});

test("free and ended access", () => {
  const free = see(paid("a4"), "free");
  assert.deepEqual([free.isFree, free.access, free.receipts, free.refunds], [true, [], [], []]);
  const ended = see(paid("a4"), "ended");
  assert.deepEqual(ended.access, [{ value: "Access ended on 4 January 2028.", note: "Your results stay here." }]);
  assert.equal(ended.receipts.length, 1, "receipts stay");
  assert.deepEqual(ended.refunds, []);
  assert.equal(ended.plan.isOver, true);
});

test("every sample opens, and none does in production", () => {
  for (const sample of ACCOUNT_SAMPLES) assert.ok(see(paid(`s-${sample}`), sample).exam, sample);
  assert.equal(accountSample(B2C, "constructor"), null);
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    assert.equal(accountSample(B2C, "free"), null);
  } finally {
    process.env.NODE_ENV = before;
  }
});

test("a preview says what moves and saves nothing; saving does exactly that", () => {
  const account = paid("a5");
  const days = { examDate: "2027-01-31" };
  const preview = changePlan(account, exam, null, days, true);
  assert.equal(savedPlan(account, exam, null).record.inputs.examDate, "2027-01-24");
  assert.ok(preview.changes.some(({ text }) => /^Mock 2 moves from .+ to .+ January\.$/.test(text)), JSON.stringify(preview));
  assert.ok(preview.changes.some(({ text }) => text === "Reviews only on Fri 29 and Sat 30 January."));
  assert.deepEqual(changePlan(account, exam, null, days, false), preview);
  const { record } = savedPlan(account, exam, null);
  assert.equal(record.inputs.examDate, "2027-01-31");
  assert.deepEqual(record.plan.mocks.map((mock) => mock.n), [2, 3], "mock 1 is done, so only 2 and 3 are planned");
});

test("days without 105 minutes warn that mocks no longer fit", () => {
  const short = { ...minutes, sat: 45, sun: 45 };
  const { changes } = changePlan(paid("a6"), exam, null, { minutes: short }, true);
  assert.ok(changes.some(({ text, isWarning }) => isWarning && text === "Mocks 2 and 3 no longer fit. Full mocks need 105 minutes in one sitting."), JSON.stringify(changes));
});

test("dates and days that can't make a plan are refused, and nothing changes", () => {
  const account = paid("a7");
  assert.ok("errors" in changePlan(account, exam, null, { examDate: TODAY }, false));
  assert.ok("errors" in changePlan(account, exam, null, { examDate: "2027-02-31" }, false));
  assert.ok("errors" in changePlan(account, exam, null, { minutes: { ...minutes, mon: null } }, false));
  assert.equal(savedPlan(account, exam, null).record.inputs.examDate, "2027-01-24");
  assert.equal(changeTimeZone(account, exam, null, "Mars/Base"), "unknown");
  assert.equal(changeTimeZone(account, exam, null, "Europe/Berlin"), "saved");
  assert.equal(savedPlan(account, exam, null).record.inputs.timeZone, "Europe/Berlin");
  assert.deepEqual(changePlan(paid("a7"), exam, { name: "no-plan", today: TODAY, mocksStarted: 0, plan: "none" }, { examDate: "2027-02-20" }, false), { refused: "no-plan" });
});

test("a plan without the new input is built as before", () => {
  const inputs = { examDate: "2027-01-24", noDate: false, minutes, timeZone: "UTC" };
  const { plan } = newPlan(exam, "g", inputs, null, "2027-01-04");
  assert.deepEqual(plan.mocks.map((mock) => mock.n), [1, 2, 3]);
  assert.deepEqual(planChanges(plan, plan), [{ text: "Your mocks and reviews-only days stay where they are." }]);
});

test("extra time from the settings lengthens the next mock", () => {
  const { account } = logIn();
  saveSettings(account.id, { extraTime: 25 });
  const { attempt } = startMock(account.id, B2C, 1, 1, settingsOf(account.id).extraTime);
  assert.equal(attempt.endsAt - attempt.startedAt, 105 * 1.25 * 60_000);
});

test("a new email works only after its link, once, and never on opening alone", async () => {
  const { account, email, token } = logIn();
  const sent = await send(account, " New-Address@Example.com ");
  assert.equal(waitingEmail(account.id), "new-address@example.com");
  assert.deepEqual(openEmailLink(tokenOf(sent)), { email: "new-address@example.com", current: "a***@example.com" }, "the page names both, the old one partly hidden");
  const phone = signInForDev(email, { checks: {}, plans: {} });
  const other = logIn();
  assert.equal(accountForSession(token).email, email, "opening the link changes nothing");
  assert.equal(changeEmail(tokenOf(sent)), "changed");
  assert.deepEqual([accountForSession(token), accountForSession(phone)], [null, null], "every old login has ended");
  assert.ok(accountForSession(other.token), "other learners stay logged in");
  assert.equal(accountForSession(signInForDev("new-address@example.com", { checks: {}, plans: {} })).id, account.id, "the same account under its new address");
  assert.equal(changeEmail(tokenOf(sent)), "expired", "once");
  assert.equal(waitingEmail(account.id), null);
});

test("an email link ends after an hour, and a newer request replaces it", async () => {
  const { account } = logIn();
  const old = await send(account, "first@example.com", Date.now() - 61 * 60_000);
  assert.equal(changeEmail(tokenOf(old)), "expired");
  const one = await send(account, "one@example.com");
  const two = await send(account, "two@example.com");
  assert.equal(changeEmail(tokenOf(one)), "expired");
  assert.equal(openEmailLink(tokenOf(two)).email, "two@example.com");
});

test("an address with an account of its own can't be taken over", async () => {
  const mine = logIn();
  const other = logIn();
  const sent = await send(mine.account, other.email);
  assert.equal(sent.ok, true, "asking doesn't say that the address is known");
  assert.equal(changeEmail(tokenOf(sent)), "taken");
  assert.equal(accountForSession(other.token).id, other.account.id);
  assert.equal(accountForSession(mine.token).email, mine.email);
});

test("log out on every device ends all sessions of this account only", () => {
  const { account, email, token } = logIn();
  const phone = signInForDev(email, { checks: {}, plans: {} });
  const other = logIn();
  endEverySession(account.id);
  assert.deepEqual([accountForSession(token), accountForSession(phone)], [null, null]);
  assert.ok(accountForSession(other.token));
});

test("log out on every device also cancels a new email that is still waiting", async () => {
  const { account, email } = logIn();
  const other = logIn();
  const sent = await send(account, "not-mine@example.com");
  const theirs = await send(other.account, "theirs@example.com");
  endEverySession(account.id);
  assert.equal(waitingEmail(account.id), null);
  assert.equal(openEmailLink(tokenOf(sent)), null);
  assert.equal(changeEmail(tokenOf(sent)), "expired", "whoever asked for it can't take the account over");
  assert.equal(accountForSession(signInForDev(email, { checks: {}, plans: {} })).id, account.id);
  assert.equal(openEmailLink(tokenOf(theirs)).email, "theirs@example.com", "another learner's link still works");
});

test("deleting takes the practice sets and saved questions, and nobody else's", () => {
  const { account } = logIn();
  const other = logIn();
  for (const { id } of [account, other.account]) {
    getSet("sample", id).flagged.add(2);
    savedOf(id).set("a-question", "2027-01-13T09:00:00.000Z");
  }
  deleteEverything(account);
  assert.deepEqual([getSet("sample", account.id).flagged.size, savedOf(account.id).size], [0, 0]);
  assert.deepEqual([getSet("sample", other.account.id).flagged.size, savedOf(other.account.id).size], [1, 1]);
});

test("a refund request that is waiting outlives the account, with an address to reply to", () => {
  const account = paid("a8");
  assert.equal(requestRefund(account, exam, null, { receipt: "RL-2027-0001", product: B2C }, "Not for me"), "requested");
  deleteEverything(account);
  const kept = [...globalThis.__rlRefunds].filter(([key]) => key.startsWith(`${account.id}|`)).map(([, request]) => request);
  assert.equal(kept.length, 1);
  assert.deepEqual([kept[0].reason, kept[0].email], ["Not for me", account.email]);
});

test("deleting takes the login, its links, the mocks and the settings, and nobody else's", async () => {
  const { account, email, token } = logIn();
  const other = logIn();
  for (const { id } of [account, other.account]) {
    saveSettings(id, { textSize: "larger" });
    startMock(id, B2C, 1, 1);
  }
  const link = await requestSignInLink({ email, guestId: "g", planId: null, next: null, intent: "log-in", origin: "http://localhost", ip: "10.1.1.1" });
  const change = await send(account, "later@example.com");
  deleteEverything(account);
  assert.equal(accountForSession(token), null);
  assert.ok(!openSignInLink(tokenOf(link)), "an old login link opens nothing");
  assert.equal(changeEmail(tokenOf(change)), "expired");
  assert.deepEqual([attemptsOf(account.id).length, settingsOf(account.id).textSize], [0, "normal"]);
  assert.deepEqual([attemptsOf(other.account.id).length, settingsOf(other.account.id).textSize], [1, "larger"]);
});
