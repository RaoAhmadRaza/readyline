// Screen 17: where a login may lead, what it moves, and what the menu shows.
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import "./helpers/resolve-ts.mjs";

const { loginPath, needsLogin, nextPath, withParam } = await import("@/lib/nextPath");
const { afterLogin } = await import("@/lib/afterLogin");
const { LINK_TTL_MS, ADDRESS_RATE_LIMIT, RATE_LIMIT } = await import("@/lib/emailLink");
const { deriveProgress, PROGRESS_TTL_DAYS } = await import("@/lib/progress");
const { savedWork } = await import("@/components/login/savedRow");
const { countText, itemHref, ITEMS, placeOf } = await import("@/components/app-menu/items");
const { isMoved } = await import("@/components/app-menu/guestCopies");
const auth = await import("@/mocks/auth");
const { menuLearner, SAMPLE_EMAIL } = await import("@/mocks/learner");
const { newPlan } = await import("@/mocks/planStore");
const { getExamPage } = await import("@/data/exams/pages");

mock.method(console, "log", () => {}); // the development mailer prints every link

const B2C = "b2c-commerce-developer";
const SALES = "agentforce-sales-consultant";
const NOW = Date.parse("2026-12-29T10:00:00Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WEEK = { mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 };
const INPUTS = { examDate: "2027-01-24", noDate: false, minutes: WEEK, timeZone: "Asia/Karachi" };

let count = 0;
const guest = () => `00000000-0000-4000-8000-${String(++count).padStart(12, "0")}`;
const ask = (over = {}, now = NOW) =>
  auth.requestSignInLink(
    { email: `learner${++count}@example.com`, guestId: guest(), planId: null, next: null, intent: "log-in", origin: "http://localhost", ip: "unknown", ...over },
    now,
  );
const tokenOf = ({ link }) => new URL(link).searchParams.get("token");

test("a login may return to our own signed-in pages and the guide", () => {
  for (const path of ["/home", "/start", "/start?exam=b2c-commerce-developer", "/account", `/exams/${B2C}/my-plan`, `/exams/${B2C}/mocks/3/result`, `/exams/${B2C}/guide/setup`, "/checkout"]) {
    assert.equal(nextPath(path), path);
  }
});

test("any other return address is refused", () => {
  const bad = ["//evil.com", "/\\evil.com", "/%2F%2Fevil.com", "%2F%2Fevil.com", "https://evil.com", "https:evil.com", "/home//evil.com", "/home/../api", "/home?next=https://evil.com", "/api/me", "/auth/callback", "/login", "/pricing", "/home#x", "/home\n", "", null, undefined, ["/home"], `/home?${"a".repeat(400)}`];
  for (const value of bad) assert.equal(nextPath(value), null, String(value));
});

test("signed-in pages need a login; the guide and checkout don't", () => {
  for (const path of ["/home", "/start", "/account", "/account/receipts/1", `/exams/${B2C}/practice`, `/exams/${SALES}/exam-day`]) assert.ok(needsLogin(path), path);
  for (const path of ["/", "/login", "/exams", `/exams/${B2C}`, `/exams/${B2C}/plan`, `/exams/${B2C}/guide`, `/exams/${B2C}/guide/setup`, "/checkout"]) assert.ok(!needsLogin(path), path);
  assert.equal(loginPath("/start?exam=x"), "/login?next=%2Fstart%3Fexam%3Dx");
  assert.equal(withParam("/home?a=1#plan", "migrated", "1"), "/home?a=1&migrated=1#plan");
});

test("a login leads to the waiting choice, then the page asked for, then home or the first set-up", () => {
  const login = { pendingExam: null, next: null, hasPlan: false, moved: null, checkExam: null };
  assert.equal(afterLogin({ ...login, pendingExam: B2C, next: "/account" }), `/auth/replace-plan?exam=${B2C}`);
  assert.equal(afterLogin({ ...login, next: "/account", hasPlan: true }), "/account");
  assert.equal(afterLogin({ ...login, hasPlan: true }), "/home#plan");
  assert.equal(afterLogin({ ...login, hasPlan: true, moved: "check-and-plan" }), "/home?migrated=1#plan");
  assert.equal(afterLogin(login), "/start");
  assert.equal(afterLogin({ ...login, moved: "check", checkExam: B2C }), `/start?exam=${B2C}&migrated=check`);
});

test("a login link works without a plan, once, for one hour", async () => {
  const token = tokenOf(await ask({ next: "/account" }));
  assert.ok(auth.openSignInLink(token, NOW + HOUR - 1), "looking doesn't spend it");
  const login = auth.redeemSignInLink(token, NOW + HOUR - 1);
  assert.equal(login.next, "/account");
  assert.equal(login.hasPlan, false);
  assert.equal(login.moved, null);
  assert.equal(auth.redeemSignInLink(token, NOW + HOUR - 1), null, "used once");
  assert.equal(auth.openSignInLink(token, NOW + HOUR - 1), null);
  assert.equal(LINK_TTL_MS, HOUR);
  assert.equal(auth.redeemSignInLink(tokenOf(await ask()), NOW + HOUR), null, "too late");
  assert.equal(auth.redeemSignInLink("made-up", NOW), null);
});

test("sends are limited per email, per device and per network address", async () => {
  const later = NOW + 2 * HOUR;
  const email = "limited@example.com";
  for (let i = 0; i < RATE_LIMIT.max; i++) assert.ok((await ask({ email }, later)).ok);
  assert.deepEqual(await ask({ email }, later), { ok: false, error: "rate_limited" });
  const guestId = guest();
  for (let i = 0; i < RATE_LIMIT.max; i++) assert.ok((await ask({ guestId }, later)).ok);
  assert.equal((await ask({ guestId }, later)).ok, false);
  const ip = "203.0.113.7";
  for (let i = 0; i < ADDRESS_RATE_LIMIT.max; i++) assert.ok((await ask({ ip }, later)).ok);
  assert.equal((await ask({ ip }, later)).ok, false);
  assert.ok((await ask({ ip }, later + HOUR)).ok, "open again after an hour");
});

test("a plan made in the first set-up is saved to that account only", async () => {
  const [one, other] = await Promise.all([ask(), ask()]);
  const sessions = [one, other].map((sent) => auth.redeemSignInLink(tokenOf(sent), NOW).sessionToken);
  const [mine, theirs] = sessions.map((token) => auth.accountForSession(token));
  assert.ok(auth.saveAccountPlan(mine.id, newPlan(getExamPage(B2C), mine.id, INPUTS, null, "2026-12-29")));
  assert.deepEqual(Object.keys(auth.accountForSession(sessions[0]).plans), [B2C]);
  assert.deepEqual(theirs.plans, auth.accountForSession(sessions[1]).plans);
  assert.equal(auth.saveAccountPlan("nobody", {}), false);
  auth.endSession(sessions[0]);
  assert.equal(auth.accountForSession(sessions[0]), null, "logged out");
});

test("the menu shows the learner's exams and opens on the right one", () => {
  const account = { email: "zara@example.com", checks: {}, plans: { [SALES]: {}, [B2C]: {} } };
  const menu = menuLearner(account);
  assert.equal(menu.initial, "Z");
  assert.equal(menu.activeExam, B2C, "the newest plan");
  assert.equal(menu.reviewsDue, 0);
  assert.equal(menuLearner(account, SALES).activeExam, SALES);
  assert.equal(menuLearner(account, "made-up").activeExam, B2C);
  assert.equal(menuLearner(account, "__proto__").activeExam, B2C);
  assert.deepEqual(menuLearner({ ...account, plans: { [SALES]: {} } }, B2C).exams.map(({ slug }) => slug), [SALES]);
  assert.equal(menuLearner({ ...account, plans: {} }).exams.length, 2, "nothing yet: every exam");
  assert.equal(menuLearner({ ...account, email: SAMPLE_EMAIL }).reviewsDue, 6);
  assert.equal(countText(99), "99");
  assert.equal(countText(100), "99+");
});

test("each address marks its menu item", () => {
  for (const { key } of ITEMS) assert.equal(placeOf(itemHref(key, B2C)).item, key);
  assert.deepEqual(placeOf(`/exams/${B2C}/guide/setup`), { exam: B2C, item: "guide" });
  assert.equal(placeOf(`/exams/${B2C}/reviews`).item, "practice");
  assert.equal(placeOf(`/exams/${B2C}/exam-day`).item, "mocks");
  assert.deepEqual(placeOf("/account"), { exam: null, item: null });
  assert.equal(placeOf(`/exams/${B2C}/constructor`).item, null);
});

const at = (daysAgo) => new Date(NOW - daysAgo * DAY).toISOString();
const order = Array.from({ length: 10 }, (_, i) => `q${i}`);
const check = (exam, answered, right, daysAgo) =>
  JSON.stringify({
    id: "s1",
    exam,
    order,
    startedAt: at(daysAgo),
    status: answered === 10 ? "finished" : "in_progress",
    answers: Object.fromEntries(order.slice(0, answered).map((id, i) => [id, { correct: i < right, at: at(daysAgo) }])),
  });
const row = (stored) => savedWork([B2C, SALES], (key) => stored[key] ?? null, NOW, PROGRESS_TTL_DAYS, deriveProgress);

test("the saved-work row names the guest's most recent work", () => {
  const plan = JSON.stringify({ planId: "p1", createdAt: at(1), saved: false });
  assert.deepEqual(row({ [`rl:check:${B2C}`]: check(B2C, 10, 6, 2) }), { title: "Your check is safe: 6 of 10.", line: "It moves into your account." });
  assert.equal(row({ [`rl:check:${B2C}`]: check(B2C, 4, 2, 2) }).title, "Your check is safe: 4 of 10 answered.", "no score for an unfinished check");
  assert.deepEqual(row({ [`rl:check:${B2C}`]: check(B2C, 10, 6, 2), [`rl:plan:${B2C}`]: plan }), {
    title: "Your check and plan are safe.",
    line: "They move into your account.",
  });
  assert.equal(row({ [`rl:check:${B2C}`]: check(B2C, 10, 6, 5), [`rl:check:${SALES}`]: check(SALES, 10, 9, 1) }).title, "Your check is safe: 9 of 10.");
});

test("no saved-work row for nothing, old, damaged or unanswered work", () => {
  assert.equal(row({}), null);
  assert.equal(row({ [`rl:check:${B2C}`]: check(B2C, 10, 6, 31) }), null);
  assert.equal(row({ [`rl:plan:${B2C}`]: JSON.stringify({ planId: "p1", createdAt: at(31) }) }), null);
  assert.equal(row({ [`rl:check:${B2C}`]: "{", [`rl:plan:${B2C}`]: "{" }), null);
  assert.equal(row({ [`rl:check:${B2C}`]: check(B2C, 0, 0, 1) }), null);
});

test("after a login, this device's finished copies go and an unfinished check stays", () => {
  assert.ok(isMoved(`rl:plan:${B2C}`, "{}"));
  assert.ok(isMoved(`rl:plan-draft:${B2C}`, "{}"));
  assert.ok(isMoved(`rl:check:${B2C}`, check(B2C, 10, 6, 1)));
  assert.ok(!isMoved(`rl:check:${B2C}`, check(B2C, 4, 2, 1)));
  for (const key of ["rl:check:abandon-queue", "rl:cart", "rl:reports"]) assert.ok(!isMoved(key, "[]"), key);
});
