// Screen 8: the email sign-in's pure rules (src/mocks/authRules.ts) and shared link rules (src/lib/emailLink.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { isEmail, LINK_TTL_MS, maskEmail, RATE_LIMIT } from "../src/lib/emailLink.ts";
import { mergeAnswers, mergeGuest, normalizeEmail, rateLimit, tokenStatus } from "../src/mocks/authRules.ts";

const HOUR = 60 * 60 * 1000;
const T0 = Date.parse("2026-12-21T09:00:00Z");

/** Replays sends through the limiter like the store does, keyed by email and device. */
function limiter() {
  let hits = {};
  return (email, guestId, now) => {
    const keys = [`email:${normalizeEmail(email)}`, `guest:${guestId}`];
    const { allowed, next } = rateLimit(Object.fromEntries(keys.map((key) => [key, hits[key] ?? []])), now, RATE_LIMIT);
    hits = { ...hits, ...next };
    return allowed;
  };
}

test("the 6th send within the hour is refused for the same email, whatever its case and spaces", () => {
  const send = limiter();
  const results = Array.from({ length: 6 }, (_, i) => send(i % 2 ? " A@Example.com " : "a@example.com", `guest-${i}`, T0 + i));
  assert.deepEqual(results, [true, true, true, true, true, false]);
});

test("another email from the same device counts toward the device limit", () => {
  const send = limiter();
  for (let i = 0; i < 5; i++) assert.equal(send(`learner${i}@example.com`, "guest-1", T0 + i), true);
  assert.equal(send("fresh@example.com", "guest-1", T0 + 10), false);
  assert.equal(send("fresh@example.com", "guest-2", T0 + 10), true);
});

test("sends leave the window after an hour, and refused sends are not counted", () => {
  const send = limiter();
  for (let i = 0; i < 5; i++) send("a@example.com", "guest-1", T0);
  assert.equal(send("a@example.com", "guest-1", T0 + HOUR - 1), false);
  assert.equal(send("a@example.com", "guest-1", T0 + HOUR), true);
});

test("rateLimit leaves its input untouched", () => {
  const hits = Object.freeze({ k: Object.freeze([T0]) });
  const { next } = rateLimit(hits, T0 + 1, RATE_LIMIT);
  assert.deepEqual(next.k, [T0, T0 + 1]);
  assert.deepEqual(hits.k, [T0]);
});

test("a link works once, for LINK_TTL_MS", () => {
  const link = { createdAt: T0, usedAt: null };
  assert.equal(LINK_TTL_MS, HOUR);
  assert.equal(tokenStatus(undefined, T0, LINK_TTL_MS), "unknown");
  assert.equal(tokenStatus(link, T0 + LINK_TTL_MS - 1, LINK_TTL_MS), "ok");
  assert.equal(tokenStatus(link, T0 + LINK_TTL_MS, LINK_TTL_MS), "expired");
  assert.equal(tokenStatus({ ...link, usedAt: T0 + 5 }, T0 + 10, LINK_TTL_MS), "used");
});

const answer = (correct, at) => ({ correct, dontKnow: false, at });

test("merging answers keeps both sides and the newer answer per question", () => {
  const account = { q1: answer(false, "2026-12-01T00:00:00Z"), q2: answer(true, "2026-12-20T00:00:00Z"), q4: answer(true, "2026-12-05T00:00:00Z") };
  const guest = { q1: answer(true, "2026-12-21T00:00:00Z"), q2: answer(false, "2026-12-10T00:00:00Z"), q3: answer(false, "2026-12-21T00:00:00Z"), q4: answer(false, "2026-12-05T00:00:00Z") };
  assert.deepEqual(mergeAnswers(account, guest), { q1: guest.q1, q2: account.q2, q3: guest.q3, q4: account.q4 });
});

test("a guest plan moves into an account without one, and waits when the account has one", () => {
  const account = { checks: { b2c: { q1: answer(true, "2026-12-01T00:00:00Z") } }, plans: { b2c: "saved-b2c" } };
  const guest = { checks: { b2c: { q2: answer(false, "2026-12-21T00:00:00Z") }, sales: {} }, plans: { b2c: "new-b2c", sales: "new-sales" } };
  const merged = mergeGuest(account, guest);
  assert.deepEqual(merged.plans, { b2c: "saved-b2c", sales: "new-sales" });
  assert.deepEqual(merged.pending, { b2c: "new-b2c" });
  assert.deepEqual(Object.keys(merged.checks.b2c).sort(), ["q1", "q2"]);
  assert.deepEqual(mergeGuest({ checks: {}, plans: {} }, guest).pending, {});
});

test("isEmail and maskEmail", () => {
  for (const ok of ["a@b.co", " learner@example.com ", "first.last+tag@sub.example.org"]) assert.equal(isEmail(ok), true, ok);
  for (const bad of ["", "plain", "a@b", "a@b.c", "a b@example.com", "a@@example.com", "@example.com", 42, null, `${"a".repeat(250)}@b.co`])
    assert.equal(isEmail(bad), false, String(bad));
  assert.equal(maskEmail("ahmad@gmail.com"), "a***@gmail.com");
  assert.equal(maskEmail("  x@example.com "), "x***@example.com");
});
