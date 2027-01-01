// Screen 21: when a missed question comes back, what the page says, and that no answer leaks from the lists.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { afterAnswer, dueOn, isDue, isTab, reviewsView } = await import("@/components/reviews/logic");
const { todayIn } = await import("@/components/plan/logic");
const { REVIEWS } = await import("@/config/reviews");
const { addDays } = await import("@/lib/planBuilder");
const { deleteEverything } = await import("@/mocks/account/facts");
const { SAMPLE_INPUTS } = await import("@/mocks/exam-day/facts");
const { myPlanFacts } = await import("@/mocks/my-plan/facts");
const { newPlan } = await import("@/mocks/planStore");
const { tickPlan } = await import("@/mocks/practice/plan");
const { getExamPage } = await import("@/data/exams/pages");
const { checkItems } = await import("@/mocks/check/bank");
const { homeFacts, reviewsDue, SAMPLE_EMAIL } = await import("@/mocks/home");
const { finishAttempt, newSample } = await import("@/mocks/mock-exam/store");
const { doneView } = await import("@/components/practice-done/logic");
const { doneFacts } = await import("@/mocks/practice/done");
const { startSet } = await import("@/mocks/practice/start");
const store = await import("@/mocks/practice/store");
const { loadReviews, reviewsFacts, setSaved, startReviews, tickReviews } = await import("@/mocks/reviews/page");

const B2C = getExamPage("b2c-commerce-developer");
const SALES = getExamPage("agentforce-sales-consultant");
let count = 0;
const learner = (email, checks = {}) => ({ id: `reviews-${++count}`, email: email ?? `reviews-${count}@example.com`, checks, plans: {} });
const ahmed = () => learner(SAMPLE_EMAIL);
const view = async (sample, account = learner()) => reviewsView(await loadReviews(account, B2C, sample));
const now = (account) => reviewsView(reviewsFacts(account, B2C));
const allRows = ({ mistakes }) => mistakes.groups.flatMap(({ rows }) => rows);

/** Opens the set a start made, and answers every question. */
function doSet(account, body, isRight = () => true) {
  const set = store.getSet(startReviews(account, B2C, body).split("/").at(-1), account.id);
  set.items.forEach(({ key }, i) => store.answer(set, isRight(i) ? { n: i + 1, selected: key.correctOptionIds, dontKnow: false } : { n: i + 1, selected: [], dontKnow: true }));
  store.finishSet(set);
  return set;
}

// ---------------------------------------------------------------- The schedule

const mistake = { id: "q", text: "", topic: "", section: "", missed: 1, step: 0, last: "2027-01-10" };

test("a miss returns after 1, 3 and 7 days, then leaves the list", () => {
  assert.deepEqual(REVIEWS.intervals, [1, 3, 7]);
  const days = [];
  let left = mistake;
  while (left) {
    days.push(dueOn(left));
    left = afterAnswer(left, true, dueOn(left));
  }
  assert.deepEqual(days, ["2027-01-11", "2027-01-14", "2027-01-21"]);
});

test("a wrong answer starts again from 1 day, at any time", () => {
  for (const step of [0, 1, 2]) {
    const after = afterAnswer({ ...mistake, step }, false, "2027-01-10");
    assert.deepEqual([after.step, after.missed, dueOn(after)], [0, 2, "2027-01-11"]);
  }
});

test("a right answer before its day changes nothing", () => {
  assert.equal(isDue(mistake, "2027-01-10"), false);
  assert.equal(afterAnswer(mistake, true, "2027-01-10"), mistake);
});

// ---------------------------------------------------------------- The words of every state

test("due today: six, their minutes, one start, and the days ahead", async () => {
  const { counts, due, saved } = await view("day");
  assert.deepEqual([counts.due, counts.mistakes, saved.length], [6, 17, 3]);
  assert.deepEqual([due.title, due.detail], ["6 reviews due today.", "About 9 minutes, from all sections."]);
  assert.deepEqual(due.starts, [{ label: "Start reviews" }]);
  assert.deepEqual(due.coming.map(({ day, count }) => `${day} ${count}`), ["Fri 3", "Sat 5", "Sun 0", "Mon 1", "Tue 0", "Wed 0", "Thu 2"]);
  assert.deepEqual(due.steps, ["1 day later", "3 days later", "7 days later, then it leaves your list"]);
  assert.equal(due.wrong, "Get one wrong and it starts again from 1 day.");
});

test("the numbers agree: due today and the days ahead add up to all mistakes", async () => {
  for (const name of ["day", "none-due", "missed"]) {
    const { counts, due, mistakes } = await view(name);
    assert.equal(counts.due + due.coming.reduce((sum, day) => sum + day.count, 0), counts.mistakes, name);
    assert.equal(allRows({ mistakes }).length, counts.mistakes, name);
    assert.equal(allRows({ mistakes }).filter((row) => row.isDue).length, counts.due, name);
  }
});

test("nothing due: the next day, and something new to practise", async () => {
  const { due } = await view("none-due");
  assert.deepEqual([due.title, due.detail, due.starts], ["Nothing due today.", "Next: 3 on Friday.", []]);
  assert.equal(due.newHref, "/exams/b2c-commerce-developer/practice");
});

test("after missed days: all or five, with no word of blame", async () => {
  const { due } = await view("missed");
  assert.deepEqual([due.title, due.detail], ["9 reviews are waiting.", "Do them all, or start with 5."]);
  assert.deepEqual(due.starts, [{ label: "Start all 9" }, { label: "Start with 5", limit: 5 }]);
});

test("a new learner: three calm empty tabs", async () => {
  const { counts, due, mistakes, saved } = await view("new");
  assert.deepEqual(counts, { due: 0, mistakes: 0 });
  assert.deepEqual([due.title, due.detail, due.coming], ["Nothing due today.", null, null]);
  assert.deepEqual([mistakes.title, mistakes.cleared, mistakes.groups, saved], ["Questions you miss will collect here.", null, [], []]);
});

test("one of each is said in the singular", () => {
  const facts = { exam: B2C, today: "2027-01-11", sections: [{ slug: "setup", name: "Setup" }], mistakes: [{ ...mistake, section: "Setup" }], cleared: 0, saved: [] };
  const { due, mistakes } = reviewsView(facts);
  assert.deepEqual([due.title, due.detail], ["1 review due today.", "About 2 minutes, from Setup."]);
  assert.equal(mistakes.title, "1 question you still get wrong");
  assert.equal(reviewsView({ ...facts, today: "2027-01-12" }).due.title, "1 review is waiting.");
});

test("no state says overdue, and no state makes the learner feel guilty", async () => {
  for (const name of ["day", "none-due", "missed", "new"]) {
    assert.doesNotMatch(JSON.stringify(await view(name)), /overdue|\blate\b|streak|behind|should have/i, name);
  }
  const code = ["DueToday", "Mistakes", "Saved", "Waiting", "Reviews"].map((file) => readFileSync(`src/components/reviews/${file}.tsx`, "utf8")).join();
  assert.doesNotMatch(code, /overdue|streak/i);
});

// ---------------------------------------------------------------- All mistakes and Saved

test("mistakes: the section with most at stake first, then the next to return", async () => {
  const { mistakes } = await view("day", ahmed());
  assert.deepEqual([mistakes.title, mistakes.cleared], ["17 questions you still get wrong", "23 cleared so far."]);
  assert.deepEqual(mistakes.groups.map(({ name, rows }) => `${name} ${rows.length}`), [
    "Application development 6",
    "Data management using Business Manager 5",
    "Setup 4",
    "Work with a B2C site 2",
  ]);
  const [first] = mistakes.groups;
  assert.deepEqual([first.rows[0].missed, first.rows[0].when, first.rows.at(-1).when], ["Missed 3 times", "Due today", "Back on Mon 18 Jan"]);
});

test("saved: the newest first, with its day", async () => {
  const { saved } = await view("day");
  assert.deepEqual(saved.map(({ detail }) => detail.match(/Saved \w+ \d+ \w+/)[0]), ["Saved Wed 13 Jan", "Saved Mon 11 Jan", "Saved Sat 9 Jan"]);
});

test("the first two tabs hold no answer, and a saved question holds one only after a check", async () => {
  const account = learner();
  const { due, mistakes } = await view("day", account);
  assert.doesNotMatch(JSON.stringify({ due, mistakes }), /correct|options|reasons|result/i);

  const guest = learner();
  const [first] = checkItems(B2C.slug, "A");
  assert.equal(setSaved(guest.id, B2C.slug, first.id, "2027-01-13T09:00:00.000Z"), true);
  const [saved] = now(guest).saved;
  assert.equal(saved.result, null);
  assert.match(saved.detail, /Not checked yet$/);
  assert.doesNotMatch(JSON.stringify(saved), /correctOptionIds|decidingWords|"reasons"/);
  const checked = { ...guest, checks: { [B2C.slug]: { [first.id]: { correct: true, at: "2027-01-13T08:00:00.000Z" } } } };
  assert.ok(now(checked).saved[0].result);
});

test("removed and put back: the same place in the list; an unknown question can't be saved", async () => {
  const account = learner();
  const before = (await view("day", account)).saved.map(({ id }) => id);
  const { id, savedAt } = (await view("day", account)).saved[1];
  setSaved(account.id, B2C.slug, id, null);
  assert.deepEqual(now(account).saved.map((row) => row.id), before.filter((other) => other !== id));
  setSaved(account.id, B2C.slug, id, savedAt);
  assert.deepEqual(now(account).saved.map((row) => row.id), before);
  assert.equal(setSaved(account.id, B2C.slug, "nothing-here", savedAt), false);
  assert.equal(setSaved(account.id, SALES.slug, id, savedAt), false, "a question of another exam");
});

// ---------------------------------------------------------------- Whose list it is

test("a learner's own list is what they missed in the free check; another learner sees nothing", () => {
  const [first, second] = checkItems(B2C.slug, "A");
  const at = new Date().toISOString();
  const own = learner(undefined, { [B2C.slug]: { [first.id]: { correct: false, at }, [second.id]: { correct: true, at } } });
  const { counts, mistakes, due } = now(own);
  assert.deepEqual(counts, { due: 0, mistakes: 1 }, "missed today, so it returns tomorrow");
  assert.equal(allRows({ mistakes })[0].id, first.id);
  assert.match(due.detail, /^Next: 1 on /);
  assert.deepEqual(now(learner()).counts, { due: 0, mistakes: 0 });
  assert.deepEqual(reviewsView(reviewsFacts(own, SALES)).counts, { due: 0, mistakes: 0 });
});

// ---------------------------------------------------------------- Sessions

test("a finished review session: right ones move on, wrong ones return tomorrow", async () => {
  const account = learner();
  await view("day", account);
  const set = doSet(account, { from: "due" }, (i) => i > 0);
  assert.equal(set.items.length, 6);
  assert.equal(set.reviewDays.length, 6);
  const { counts, due, mistakes } = now(account);
  assert.equal(due.title, "Nothing due today.");
  // One was on its last gap (7 days), so it is cleared.
  assert.deepEqual([counts.mistakes, mistakes.cleared], [16, "24 cleared so far."]);
  assert.equal(startReviews(account, B2C, { from: "due" }), null, "nothing is left to start");
});

test("start with 5 takes five and leaves four; questions left unanswered stay due", async () => {
  const account = learner();
  await view("missed", account);
  assert.equal(doSet(account, { from: "due", limit: 5 }).items.length, 5);
  assert.equal(now(account).counts.due, 4);
  const url = startReviews(account, B2C, { from: "due" });
  const set = store.getSet(url.split("/").at(-1), account.id);
  store.answer(set, { n: 1, selected: set.items[0].key.correctOptionIds, dontKnow: false });
  store.finishSet(set);
  assert.equal(now(account).counts.due, 3);
});

test("practise these: at most ten, one section when chosen, and new ones the second time", async () => {
  const account = learner();
  await view("day", account);
  const setup = doSet(account, { from: "mistakes", section: "setup" });
  assert.deepEqual([setup.items.length, setup.name, setup.reviewDays], [4, "Setup", undefined]);
  assert.equal(doSet(account, { from: "mistakes" }).items.length, 10);
  assert.equal(startReviews(account, B2C, { from: "mistakes", section: "nothing-here" }), null);
});

test("home, the menu and the end of a set show the same count as this page", async () => {
  const account = ahmed();
  const homeTask = () => homeFacts(account, B2C).tasks.find(({ type }) => type === "reviews");
  assert.equal(now(account).counts.due, 6);
  assert.deepEqual([homeTask().dueCount, homeTask().minutes, reviewsDue(account, B2C)], [6, 9, 6]);
  const set = doSet(account, { from: "due", limit: 2 });
  assert.equal(now(account).counts.due, 4);
  assert.equal(homeTask().dueCount, 4);
  assert.equal(reviewsDue(account, B2C), 4);
  assert.equal(doneFacts(set, account, B2C).reviewsDue, 4);
  doSet(account, { from: "due" });
  assert.equal(reviewsDue(account, B2C), 0);
});

// ---------------------------------------------------------------- Misses in ordinary practice (18)

const DAY_MS = 86_400_000;
/** Starts ten ordinary questions. They go round four samples, so questions 1, 5 and 9 are the same one. */
const practise = (account, mode = "practice") => store.getSet(startSet(account, { exam: B2C.slug, section: "all", size: 10, mode }).url.split("/").at(-1), account.id);
const answerAt = (set, n, isRight) => store.answer(set, isRight ? { n, selected: set.items[n - 1].key.correctOptionIds, dontKnow: false } : { n, selected: [], dontKnow: true });

test("misses in an ordinary practice set come back the next day, as its end page says", (t) => {
  // 2 in the morning on Tuesday 2 February for this learner, and still Monday in UTC.
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-02-01T21:00:00Z") });
  const account = learner();
  account.plans = { [B2C.slug]: newPlan(B2C, account.id, { ...SAMPLE_INPUTS, examDate: "2027-03-01", timeZone: "Asia/Karachi" }, null, "2027-02-02") };
  const set = practise(account);
  answerAt(set, 1, false);
  assert.deepEqual(now(account).counts, { due: 0, mistakes: 1 }, "at once: the card already said that it comes back");
  for (let n = 2; n <= 10; n += 1) answerAt(set, n, n !== 2);
  store.finishSet(set);

  assert.equal(doneView(doneFacts(set, account, B2C)).comesBack, "2 questions come back tomorrow.");
  const { counts, mistakes, due } = now(account);
  assert.deepEqual([counts, due.detail], [{ due: 0, mistakes: 2 }, "Next: 2 on Wednesday."]);
  assert.deepEqual(allRows({ mistakes }).map(({ id, missed, when }) => [id, missed, when]), [
    [set.items[0].question.id, "Missed once", "Back on Wed 3 Feb"],
    [set.items[1].question.id, "Missed once", "Back on Wed 3 Feb"],
  ]);

  t.mock.timers.tick(DAY_MS);
  assert.equal(now(account).due.title, "2 reviews due today.");
  doSet(account, { from: "due" }, (i) => i === 0);
  assert.deepEqual(allRows(now(account)).map(({ missed, when }) => [missed, when]), [
    ["Missed 2 times", "Back on Thu 4 Feb"],
    ["Missed once", "Back on Sat 6 Feb"],
  ]);
  assert.deepEqual(now(learner()).counts, { due: 0, mistakes: 0 }, "nobody else's list");
});

test("a set left open over midnight: each miss counts from its own day", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-02-01T12:00:00Z") });
  const account = learner();
  const set = practise(account);
  answerAt(set, 1, false);
  t.mock.timers.tick(2 * DAY_MS);
  answerAt(set, 2, false);
  assert.deepEqual(allRows(now(account)).map(({ when }) => when), ["Due today", "Back on Thu 4 Feb"]);
});

test("exam style: nothing shows before the end; then wrong and blank answers come back", () => {
  const account = learner();
  const set = practise(account, "exam");
  const right = Object.fromEntries([1, 2, 5, 6, 9, 10].map((n) => [n, set.items[n - 1].key.correctOptionIds]));
  const wrong = set.items[2].question.options.find(({ id }) => !set.items[2].key.correctOptionIds.includes(id)).id;
  store.saveProgress(set, account.id, { answers: { ...right, 3: [wrong], 7: [wrong] } });
  assert.equal(now(account).counts.mistakes, 0, "the list would give away what is wrong");
  store.finishSet(set);
  assert.deepEqual(
    allRows(now(account)).map(({ id, missed }) => [id, missed]).sort(),
    [[set.items[2].question.id, "Missed 2 times"], [set.items[3].question.id, "Missed 2 times"]].sort(),
  );
});

test("a question already on the list: a miss in practice starts it again from 1 day, a right answer changes nothing", () => {
  const account = ahmed();
  const first = () => allRows(now(account)).find(({ id }) => id === "q_b2c_0142");
  const set = practise(account);
  answerAt(set, 1, true);
  assert.deepEqual([first().missed, first().when, now(account).counts.due], ["Missed 3 times", "Due today", 6]);
  answerAt(set, 5, false); // the same question again
  assert.deepEqual([first().missed, first().when], ["Missed 4 times", "Back on Fri 15 Jan"]);
  assert.deepEqual([now(account).counts.due, reviewsDue(account, B2C)], [5, 5], "home and the menu agree");
});

test("sample sets and mock questions never join the list", () => {
  const account = learner();
  const sample = store.getSet("sample-done", account.id);
  store.finishSet(sample);
  const { id } = newSample(account.id);
  finishAttempt(id);
  assert.ok(homeFacts(account, B2C).mocks.at(-1).right < 60, "a finished mock with wrong answers");
  assert.deepEqual(now(account).counts, { due: 0, mistakes: 0 });
  assert.equal(startReviews(account, B2C, { from: "mistakes" }), null);
});

test("a sample opened by name starts afresh, without earlier practice", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const account = ahmed();
  answerAt(practise(account), 1, false);
  t.mock.timers.tick(1000);
  assert.deepEqual((await view("new", account)).counts, { due: 0, mistakes: 0 });
});

// ---------------------------------------------------------------- The plan (22)

const planToday = (account) => myPlanFacts(account, B2C, null).plan.tracked.days[0].tasks;

test("the plan's reviews are ticked only when none are left for today", () => {
  const account = ahmed();
  const reviewsTask = () => planToday(account).find(({ type }) => type === "reviews");
  now(account);
  tickReviews(account, doSet(account, { from: "due", limit: 2 }));
  assert.equal(reviewsTask().doneOn, null, "four are still due");
  tickReviews(account, doSet(account, { from: "due" }));
  assert.equal(reviewsTask().doneOn, "2027-01-14");
  assert.equal(homeFacts(account, B2C).tasks[0].isDone, true);
  assert.deepEqual(planToday(account).map(({ doneOn }) => doneOn !== null), [true, false, false], "nothing else is ticked");
});

test("reviews missed on an earlier day are ticked with today's, so they don't come back", () => {
  const today = todayIn("UTC");
  const [first] = checkItems(B2C.slug, "A");
  const at = new Date(Date.now() - 86_400_000).toISOString();
  const account = learner(undefined, { [B2C.slug]: { [first.id]: { correct: false, at } } });
  const record = newPlan(B2C, account.id, { ...SAMPLE_INPUTS, examDate: addDays(today, 30), timeZone: "UTC" }, null, addDays(today, -1));
  const reviews = { type: "reviews", dueCount: 1, minutes: 2 };
  record.plan.days[0].tasks = [reviews];
  record.plan.days[1].tasks = [reviews];
  account.plans = { [B2C.slug]: record };
  tickReviews(account, doSet(account, { from: "due" }));
  const tasks = planToday(account).filter(({ type }) => type === "reviews");
  assert.ok(tasks.length > 0 && tasks.every(({ doneOn }) => doneOn === today), JSON.stringify(tasks));
});

const doneOfPlan = (account) => planToday(account).map(({ type, doneOn }) => `${type} ${doneOn !== null}`);

test("a finished practice set of the plan's section and size ticks that task, and nothing else", () => {
  const account = ahmed();
  const untouched = ["reviews false", "drill false", "read false"];
  // Too few questions, and a set of reviews that isn't anyone's list.
  for (const id of ["sample-done-few", "sample-done-review"]) tickPlan(account, store.getSet(id, account.id));
  assert.deepEqual(doneOfPlan(account), untouched);
  const open = { ...store.getSet("sample-done", account.id), id: "open", isFinished: false, given: {} };
  tickPlan(account, open);
  assert.deepEqual(doneOfPlan(account), untouched, "not finished yet");
  tickPlan(account, store.getSet("sample-done", account.id));
  assert.deepEqual(doneOfPlan(account), ["reviews false", "drill true", "read false"]);
  assert.deepEqual(homeFacts(account, B2C).tasks.map(({ isDone }) => isDone), [false, true, false]);
});

test("one finished set ticks one task, however often it is told", () => {
  const today = todayIn("UTC");
  const account = learner();
  const record = newPlan(B2C, account.id, { ...SAMPLE_INPUTS, examDate: addDays(today, 30), timeZone: "UTC" }, null, today);
  // Five questions each: both fit into a free account's day.
  const drill = { type: "drill", section: "Setup", questions: 5, minutes: 8 };
  record.plan.days[0].tasks = [drill, drill];
  account.plans = { [B2C.slug]: record };
  const set = store.getSet("sample-done", account.id);
  tickPlan(account, set);
  tickPlan(account, set);
  assert.deepEqual(doneOfPlan(account), ["drill true", "drill false"]);
});

test("a deleted account takes its review list with it", async () => {
  const account = learner();
  await view("day", account);
  deleteEverything(account);
  assert.deepEqual(now(account).counts, { due: 0, mistakes: 0 });
});

test("the address accepts only the three tabs", () => {
  assert.deepEqual(["due", "mistakes", "saved", "other", undefined, ["due"]].map(isTab), [true, true, true, false, false, false]);
});
