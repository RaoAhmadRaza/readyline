// Screen 26: the words, rules, sections and next step of a mock result, and that nothing is told before it is finished.
import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { isTooSoon, resultView, scoreWords } = await import("@/components/mock-result/logic");
const { findResult } = await import("@/mocks/mock-exam/results");
const { mockItems } = await import("@/mocks/mock-exam/bank");
const { finishAttempt, getAttempt, newSample } = await import("@/mocks/mock-exam/store");
const { sampleMocks } = await import("@/mocks/home");
const { getExamPage } = await import("@/data/exams/pages");
const { READY } = await import("@/config/ready");
const { STORAGE } = await import("@/config/storage");

const B2C = getExamPage("b2c-commerce-developer");
const SALES = getExamPage("agentforce-sales-consultant");
const [ONE, TWO, THREE] = sampleMocks(B2C);
const PATH = "/exams/b2c-commerce-developer";
const learner = (id, inputs) => ({ id, email: `${id}@example.com`, plans: inputs ? { [B2C.slug]: { inputs } } : {} });

const view = (mocks, rest = {}) =>
  resultView({ exam: B2C, mocks, attempt: "a1", total: 60, today: mocks.at(-1).date, examDate: null, mocksLeft: 3 - mocks.length, newerUrl: null, ...rest });
/** A mock with these marks in Application development, Data management, Setup and Work with a B2C site. */
const mock = (n, rights, rest = {}) => ({ ...sampleMocks(B2C, [{ n, date: `2027-01-1${n}`, rights }])[0], ...rest });
const says = ({ title }) => title.join(" ");
const rules = (shown) => shown.rules.map(({ status, proof }) => `${status}: ${proof}`);
const buttons = ({ actions }) => actions.map(({ label }) => label);
const sample = async (name) => resultView(await findResult(learner("samples"), B2C, name).load());

// ---------------------------------------------------------------- Each state

test("mock 1: one good mock, and the sections aren't judged yet", async () => {
  const shown = await sample("sample-1");
  assert.equal(shown.label, "B2C Commerce Developer · Mock 1");
  assert.equal(says(shown), "Not yet. One good mock so far.");
  assert.equal(shown.score.words, "7 above the pass mark, 1 above the ready line.");
  assert.deepEqual(rules(shown), ["notYet: 46, one more to go", "met: 0 repeated", "waiting: Checked after mock 2", "met: Today"]);
  assert.deepEqual(shown.actions, [{ label: "Practise Setup", href: `${PATH}/practice?section=setup` }]);
  assert.equal(shown.sections[0].detail, "4 of 7", "nothing to compare a first mock with");
});

test("mock 2: Setup holds it back", async () => {
  const shown = await sample("sample-2");
  assert.equal(says(shown), "Not yet. Setup is under 60%.");
  assert.equal(shown.score.words, "8 above the pass mark, 2 above the ready line.");
  assert.deepEqual(shown.rules.map(({ name }) => name), [
    "Two mocks in a row at 45 or more",
    "Both made of unseen questions",
    "No section under 60% over both mocks",
    "Latest mock under 14 days old",
  ]);
  assert.deepEqual(rules(shown), ["met: 46, then 47", "met: 0 repeated", "notYet: Setup 8 of 14, 57%, needs 9", "met: Today"]);
  assert.deepEqual(shown.sections.map(({ name, pct, isUnder, detail, share }) => [name, pct, isUnder, detail, share]), [
    ["Setup", 57, true, "4 of 7 · same as mock 1", "11% of exam"],
    ["Application development", 81, false, "26 of 32 · same as mock 1", "53% of exam"],
    ["Data management using Business Manager", 79, false, "11 of 14 · 1 more than mock 1", "24% of exam"],
    ["Work with a B2C site", 86, false, "6 of 7 · same as mock 1", "12% of exam"],
  ]);
  assert.deepEqual(buttons(shown), ["Practise Setup"]);
  assert.deepEqual(shown.lookBack, [
    { label: "See all 60 questions", href: `${PATH}/mocks/sample-2/result/questions` },
    { label: "Gap report", href: `${PATH}/mocks/sample-2/result/report` },
  ]);
});

test("mock 3: ready", async () => {
  const shown = await sample("sample-3");
  assert.equal(shown.isReady, true);
  assert.deepEqual(shown.title, ["Ready. Two good mocks,", "no weak section."]);
  assert.equal(shown.score.words, "11 above the pass mark, 5 above the ready line.");
  assert.deepEqual(rules(shown), ["met: 47, then 50", "met: 0 repeated", "met: Setup 10 of 14, 71%", "met: Today"]);
  assert.deepEqual(shown.actions, [{ label: "Get ready for exam day", href: `${PATH}/exam-day` }]);
});

test("under the pass mark: the distance, and the section that costs the most", async () => {
  const shown = await sample("sample-below");
  assert.equal(says(shown), "Not yet. You're 10 below the ready line.");
  assert.deepEqual(shown.notes, ["Application development is costing you the most."]);
  assert.equal(shown.score.words, "4 below the pass mark, 10 below the ready line.");
  assert.deepEqual(rules(shown), ["notYet: 35, needs 45", "met: 0 repeated", "waiting: Checked after mock 2", "met: Today"]);
  assert.deepEqual(buttons(shown), ["Practise Application development"]);
});

test("too old: one more mock, or practice when none is left", async () => {
  const old = await sample("sample-old");
  assert.equal(old.isReady, false);
  assert.equal(says(old), "Not yet. Your latest mock is 16 days old.");
  assert.deepEqual(old.notes, ["You were ready on 17 January. Take one more mock to be sure."]);
  assert.equal(rules(old)[3], "notYet: 16 days ago");
  assert.deepEqual([old.lead, buttons(old)], [null, ["Take one more mock"]]);

  const used = await sample("sample-used");
  assert.deepEqual(used.notes, ["You were ready on 17 January."]);
  assert.deepEqual([used.lead, buttons(used)], ["You've used all 3 mocks.", ["Practise Application development"]]);
});

test("the exam comes first: two honest choices, and the answer stays the same", async () => {
  const shown = await sample("sample-soon");
  assert.equal(says(shown), "Not yet. Setup is under 60%.");
  assert.equal(shown.lead, "Your exam is on 24 January. That's too soon to get to ready.");
  assert.deepEqual(shown.actions, [
    { label: "Move my exam date", href: `${PATH}/my-plan` },
    { label: "Make the best of the days left", href: `${PATH}/practice?section=setup` },
  ]);
});

test("an older result keeps its own answer and date, and leads to the latest", async () => {
  const shown = await sample("sample-earlier");
  assert.equal(says(shown), "Not yet. Setup is under 60%.");
  assert.deepEqual(shown.notes, ["You've finished a newer mock."]);
  assert.equal(rules(shown)[3], "met: 16 January");
  assert.deepEqual(shown.actions, [{ label: "See your latest result", href: `${PATH}/mocks/sample-3/result` }]);
  assert.equal(view([TWO, THREE], { today: "2027-06-01", newerUrl: "/x" }).isReady, true, "it was ready that day");
});

// ---------------------------------------------------------------- Edges

test("the ready line counts from exactly 45, the pass mark from exactly 39", () => {
  assert.equal(says(view([mock(1, [25, 9, 4, 6])])), "Not yet. You're 1 below the ready line.");
  assert.equal(says(view([mock(1, [26, 9, 4, 6])])), "Not yet. One good mock so far.");
  assert.equal(scoreWords(45, B2C), "6 above the pass mark, exactly on the ready line.");
  assert.equal(scoreWords(39, B2C), "Exactly on the pass mark, 6 below the ready line.");
});

test("a section at exactly 60% is fine, one mark less is not", () => {
  const five = (n, right) => mock(n, [30, 14, 0, 7], { right: 47, sections: { ...mock(n, [30, 14, 0, 7]).sections, Setup: { right, of: 5 } } });
  assert.equal(view([five(1, 3), five(2, 3)]).isReady, true);
  const under = view([five(1, 3), five(2, 2)]);
  assert.equal(says(under), "Not yet. Setup is under 60%.");
  assert.equal(rules(under)[2], "notYet: Setup 5 of 10, 50%, needs 6");
});

test("one mock never judges a section by the rule, however weak it is", () => {
  const shown = view([mock(1, [32, 14, 1, 7])]);
  assert.equal(shown.rules[2].status, "waiting");
  assert.equal(says(shown), "Not yet. One good mock so far.");
  assert.deepEqual(buttons(shown), ["Practise Setup"]);
});

test("this mock and both mocks on different sides of 60%: one line explains it", () => {
  assert.equal(view([mock(1, [27, 11, 6, 6]), mock(2, [27, 11, 4, 6])]).sectionsNote, "The rule counts both mocks: Setup is 10 of 14, 71%.");
  assert.equal(view([mock(1, [30, 11, 2, 6]), mock(2, [27, 11, 5, 6])]).sectionsNote, "The rule counts both mocks: Setup is 7 of 14, 50%.");
  assert.equal(view([ONE, TWO]).sectionsNote, null);
});

test("one good mock and nothing weak: take one more, unless none is left", () => {
  const good = mock(1, [27, 11, 6, 6]);
  assert.deepEqual(view([good]).actions, [{ label: "Take one more mock", href: `${PATH}/mocks` }]);
  assert.deepEqual(buttons(view([good], { mocksLeft: 0 })), ["Practise Application development"]);
});

test("fewer marks than last time says so", () => {
  assert.equal(view([THREE, mock(4, [25, 11, 6, 6])]).sections.find(({ name }) => name === "Application development").detail, "25 of 32 · 2 fewer than mock 3");
});

test("too soon counts the free days between today and the exam, one mock a day", () => {
  const on = (day) => `2027-01-${day}`;
  assert.deepEqual([1, 2].map((needed) => isTooSoon(on(20), on(21), needed)), [true, true]);
  assert.deepEqual([1, 2].map((needed) => isTooSoon(on(20), on(22), needed)), [false, true]);
  assert.deepEqual([1, 2].map((needed) => isTooSoon(on(20), on(23), needed)), [false, false]);
  assert.deepEqual([on(20), on(19), null].map((exam) => isTooSoon(on(20), exam, 2)), [false, false, false], "exam day, after it, no date");
});

test("the other exam uses its own ready line and sections", () => {
  const sections = Object.fromEntries(SALES.sections.map(({ name, approx }) => [name, { right: approx - 2, of: approx }]));
  const shown = resultView({ exam: SALES, mocks: [{ n: 1, date: "2027-01-10", right: 50, repeated: 0, sections }], attempt: "a", total: 60, today: "2027-01-10", examDate: null, mocksLeft: 2, newerUrl: null });
  assert.deepEqual([shown.score.pass, shown.score.ready], [44, 50]);
  assert.deepEqual(shown.sections.map(({ name }) => name).toSorted(), SALES.sections.map(({ name }) => name).toSorted());
  assert.doesNotMatch(JSON.stringify(shown), /B2C/);
});

test("the words “Two” and “Both” need a rule of two mocks", () => assert.equal(READY.mocksInRow, 2));

test("no state shouts, blames or promises", async () => {
  for (const name of ["sample-1", "sample-2", "sample-3", "sample-below", "sample-old", "sample-used", "sample-soon", "sample-earlier"])
    assert.doesNotMatch(JSON.stringify(await sample(name)), /!|\bfail|you will pass|chance/i, name);
});

// ---------------------------------------------------------------- A mock the learner took

test("a finished mock shows the sample learner's 47", async () => {
  const account = learner("result-a");
  const { id } = newSample(account.id);
  finishAttempt(id);
  const found = findResult(account, B2C, id);
  assert.equal(found.n, 2);
  const shown = resultView(await found.load());
  assert.equal(shown.score.right, 47);
  assert.equal(says(shown), "Not yet. Setup is under 60%.");
  assert.equal(rules(shown)[3], "met: Today");
});

test("before it is finished there is only the way back to the mock, also when the time is up", () => {
  for (const secondsLeft of [600, -5]) {
    const account = learner(`result-b${secondsLeft}`);
    const { id } = newSample(account.id, { secondsLeft });
    assert.deepEqual(findResult(account, B2C, id), { isFinished: false, mockUrl: `${PATH}/mocks/${id}` });
  }
});

test("a scored mock without a finish time still opens, so the two pages can't send the learner back and forth", async () => {
  const account = learner("result-c");
  const { id } = newSample(account.id);
  finishAttempt(id);
  delete getAttempt(id, account.id).finishedAt;
  const found = findResult(account, B2C, id);
  assert.equal(found.isFinished, true);
  assert.equal(resultView(await found.load()).score.right, 47);
});

test("a mock sent late ended with its clock, on the learner's own day", async () => {
  const account = learner("result-d", { timeZone: "Asia/Karachi", noDate: true });
  const { id } = newSample(account.id, { secondsLeft: -60 });
  finishAttempt(id);
  const attempt = getAttempt(id, account.id);
  assert.equal(attempt.finishedAt, attempt.endsAt);
  attempt.finishedAt = Date.parse("2027-01-16T20:30:00Z"); // 01:30 on the 17th in Karachi
  assert.equal((await findResult(account, B2C, id).load()).mocks.at(-1).date, "2027-01-17");
});

test("someone else's mock, an unknown one and another exam's all look the same", () => {
  const { id } = newSample("result-e");
  finishAttempt(id);
  assert.equal(findResult(learner("someone-else"), B2C, id), null);
  assert.equal(findResult(learner("result-e"), SALES, id), null);
  assert.equal(findResult(learner("result-e"), B2C, "nope"), null);
  assert.equal(findResult(learner("result-e"), B2C, "constructor"), null);
  assert.equal(findResult(learner("result-e"), SALES, "sample-2"), null);
});

test("the samples don't exist in production", () => {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    assert.equal(findResult(learner("samples"), B2C, "sample-2"), null);
  } finally {
    if (before === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
});

test("nothing about the questions goes with the result", async () => {
  const account = learner("result-f");
  const { id } = newSample(account.id);
  finishAttempt(id);
  const sent = JSON.stringify(resultView(await findResult(account, B2C, id).load()));
  for (const { text } of mockItems()) assert.ok(!sent.includes(text));
  assert.doesNotMatch(sent, /#?B2C-\d/);
});

test("the one thing the page remembers is listed on the cookie page", () => assert.ok(STORAGE.some(({ key }) => key === "rl:mock-result-seen:{attempt}")));
