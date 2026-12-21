// Screen 5 ("Continue your check"): the saved-progress rules in src/lib/progress.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bannerText, deriveProgress, fillBanner, PROGRESS_TTL_DAYS, readProgress } from "../src/lib/progress.ts";

const EXAM = "b2c-commerce-developer";
const DAY = 86400000;
// Local times, so the day maths runs in whatever time zone the tests do.
const NOW = new Date(2026, 11, 21, 9, 0).getTime();
const iso = (time) => new Date(time).toISOString();
const ORDER = Array.from({ length: 10 }, (_, i) => `q${i + 1}`);
const answers = (n, at = NOW - DAY) =>
  Object.fromEntries(ORDER.slice(0, n).map((id, i) => [id, { correct: i < 6, at: iso(at + i * 1000) }]));
const check = (extra) => JSON.stringify({ id: "s-1", exam: EXAM, order: ORDER, startedAt: iso(NOW - 2 * DAY), ...extra });
const plan = (extra) => JSON.stringify({ examDate: "2027-01-24", saved: false, createdAt: iso(NOW - DAY), ...extra });
const derive = (checkRaw, planRaw = null, now = NOW) => deriveProgress(EXAM, checkRaw, planRaw, now, PROGRESS_TTL_DAYS);

test("priority: plan not saved, then check finished, then check in progress, then nothing", () => {
  const finished = check({ answers: answers(10), status: "finished", topSection: "Setup" });
  assert.equal(derive(finished, plan()).progress.kind, "plan_unsaved");
  assert.equal(derive(finished, plan({ saved: true })).progress.kind, "check_finished");
  assert.equal(derive(check({ answers: answers(3), status: "in_progress" })).progress.kind, "check_in_progress");
  assert.equal(derive(null).progress.kind, "none");
});

test("a check in progress counts the unbroken run of answers from question 1", () => {
  const progress = derive(check({ answers: answers(3), status: "in_progress", updatedQuestions: 2 })).progress;
  assert.deepEqual(
    { answered: progress.answered, next: progress.next, updated: progress.updatedQuestions, sessionId: progress.sessionId },
    { answered: 3, next: 4, updated: 2, sessionId: "s-1" },
  );
  const gap = { ...answers(3) };
  delete gap.q2;
  assert.equal(derive(check({ answers: gap, status: "in_progress" })).progress.answered, 1);
  assert.equal(derive(check({ answers: answers(10), status: "in_progress" })).progress.next, 10);
});

test("a finished check scores itself and only links inside its own exam", () => {
  const progress = (resultUrl) => derive(check({ answers: answers(10), status: "finished", topSection: "Setup", resultUrl })).progress;
  assert.equal(progress().score, 6);
  assert.equal(progress(`/exams/${EXAM}/check/result?s=1`).resultUrl, `/exams/${EXAM}/check/result?s=1`);
  for (const bad of ["https://evil.example", "//evil.example", "/exams/other/check/result", "javascript:alert(1)"]) {
    assert.equal(progress(bad).resultUrl, `/exams/${EXAM}/check/result`, bad);
  }
});

test("malformed or foreign data counts as nothing saved", () => {
  for (const raw of ["{broken", "[]", check({ exam: "other", answers: {}, status: "in_progress" }), check({ id: "../x", answers: {}, status: "in_progress" }),
    check({ order: ORDER.slice(1), answers: {}, status: "in_progress" }), check({ answers: answers(3), status: "paused" }),
    check({ answers: answers(9), status: "finished" })]) {
    assert.equal(derive(raw).progress.kind, "none", raw.slice(0, 80));
  }
  assert.equal(derive(null, plan({ examDate: "24 Jan" })).progress.kind, "none");
});

test("progress expires 30 days after the last answer, and expiry is reported so the keys get cleared", () => {
  const raw = check({ answers: answers(3, NOW), status: "in_progress", startedAt: iso(NOW) });
  assert.deepEqual(derive(raw, null, NOW + 29.9 * DAY).expired, false);
  assert.deepEqual(derive(raw, null, NOW + 30.1 * DAY), { progress: { kind: "none" }, expired: true });
});

test("readProgress clears both keys once expired, and storage that throws reads as nothing", () => {
  const store = new Map([[`rl:check:${EXAM}`, check({ answers: answers(3, NOW - 40 * DAY), status: "in_progress", startedAt: iso(NOW - 40 * DAY) })], [`rl:plan:${EXAM}`, "{}"]]);
  globalThis.window = { localStorage: { getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) } };
  assert.deepEqual(readProgress(EXAM, NOW), { kind: "none" });
  assert.equal(store.size, 0);
  globalThis.window = { get localStorage() { throw new Error("SecurityError"); } };
  assert.deepEqual(readProgress(EXAM, NOW), { kind: "none" });
  delete globalThis.window;
});

test("relative start time: today, yesterday, n days ago; exact time for the tooltip", () => {
  const ago = (startedAt) => {
    const progress = derive(check({ answers: answers(1, NOW), status: "in_progress", startedAt: iso(startedAt) })).progress;
    return bannerText(progress, NOW).text.ago;
  };
  assert.equal(ago(new Date(2026, 11, 21, 0, 5).getTime()), "today");
  assert.equal(ago(new Date(2026, 11, 20, 23, 55).getTime()), "yesterday");
  assert.equal(ago(new Date(2026, 11, 19, 21, 40).getTime()), "2 days ago");
  const progress = derive(check({ answers: answers(1, NOW), status: "in_progress", startedAt: iso(new Date(2026, 11, 19, 21, 40).getTime()) })).progress;
  const exact = bannerText(progress, NOW).attrs.find(([, name]) => name === "data-exact")[2];
  assert.equal(exact, "19 Dec 2026, 21:40");
});

test("banner fill for a check in progress: segments, link and the updated-questions note", () => {
  const fill = (updated) => bannerText(derive(check({ answers: answers(3), status: "in_progress", updatedQuestions: updated })).progress, NOW);
  const { text, attrs } = fill(1);
  const attr = (selector, name) => attrs.find(([s, n]) => s === selector && n === name)?.[2];
  assert.equal(text.next, "4");
  assert.deepEqual(ORDER.map((_, i) => attr(`[data-rl-seg="${i + 1}"]`, "data-s")), ["done", "done", "done", "next", ...Array(6).fill("todo")]);
  assert.equal(attr('[data-rl-href="continue"]', "href"), `/exams/${EXAM}/check?q=4`);
  assert.equal(text.note, "One question was updated since you started.");
  assert.equal(attr("[data-rl-note]", "hidden"), null);
  assert.equal(fill(2).text.note, "2 questions were updated since you started.");
  assert.equal(bannerText(derive(check({ answers: answers(3), status: "in_progress" })).progress, NOW).attrs.find(([s]) => s === "[data-rl-note]")[2], "");
});

test("plan countdown: n days to go, 1 day, today, and a date in the past", () => {
  const line = (examDate) => bannerText(derive(null, plan({ examDate })).progress, NOW).text["plan-line"];
  assert.equal(line("2027-01-24"), "Exam on 24 Jan · 34 days to go.");
  assert.equal(line("2026-12-22"), "Exam on 22 Dec · 1 day to go.");
  assert.equal(line("2026-12-21"), "Exam is today.");
  assert.equal(line("2026-12-01"), "Exam on 1 Dec.");
});

test("a finished check with no costly section hides that line", () => {
  const { attrs } = bannerText(derive(check({ answers: answers(10), status: "finished" })).progress, NOW);
  assert.deepEqual(attrs.find(([s]) => s === '[data-rl="top-line"]'), ['[data-rl="top-line"]', "hidden", ""]);
});

test("fillBanner writes text and attributes, and removes an attribute for null", () => {
  const element = { attributes: { hidden: "" }, setAttribute(n, v) { this.attributes[n] = v; }, removeAttribute(n) { delete this.attributes[n]; } };
  const root = { querySelectorAll: () => [element] };
  fillBanner(root, { text: { next: "<b>4</b>" }, attrs: [["x", "hidden", null], ["x", "href", "/a"]] });
  assert.equal(element.textContent, "<b>4</b>");
  assert.deepEqual(element.attributes, { href: "/a" });
});
