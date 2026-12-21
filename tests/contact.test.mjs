import assert from "node:assert/strict";
import { test } from "node:test";
import { SUPPORT } from "../src/config/support.ts";
import { SUPPORT_EMAIL, SUPPORT_TEXT } from "../src/data/faq.ts";
import {
  countChars,
  createLimiter,
  isEmail,
  maskEmail,
  normalizeRef,
  processContact,
  replyPromiseProblem,
  topicFrom,
  validate,
} from "../src/components/contact/rules.ts";

const fields = (overrides = {}) => ({
  topic: "question",
  email: "ahmed@gmail.com",
  message: "Your explanation for #B2C-0217 links to an older page. Is the answer still right after Winter '27?",
  ref: "b2c0217",
  website: "",
  ...overrides,
});

test("characters are counted as code points, so an emoji is one", () => {
  assert.equal(countChars("👍🏽"), 2); // thumbs up + skin tone: two code points
  assert.equal(countChars("ok 👍"), 4);
  assert.equal(countChars(fields().message), 98);
  assert.equal(countChars("Help pls"), 8);
});

test("email needs a dot in the domain, and spaces around it are ignored", () => {
  assert.equal(isEmail("ahmed@gmial"), false);
  assert.equal(isEmail("a@b.co"), true);
  assert.equal(isEmail("  a@b.co  "), true);
  assert.equal(isEmail("a b@c.co"), false);
  assert.equal(isEmail(""), false);
});

test("masking keeps the first character and the domain", () => {
  assert.equal(maskEmail("ahmed@gmail.com"), "a***@gmail.com");
  assert.equal(maskEmail("a@b.co"), "@b.co");
});

test("reference codes are normalised to #EXAM-0000", () => {
  assert.equal(normalizeRef("b2c0217"), "#B2C-0217");
  assert.equal(normalizeRef(" #b2c-0217 "), "#B2C-0217");
  assert.equal(normalizeRef("AFS 0101"), "#AFS-0101");
  assert.equal(normalizeRef("b2c-g014"), "#B2C-G014");
  assert.equal(normalizeRef("hello"), "hello");
});

test("only known topics prefill", () => {
  assert.equal(topicFrom("refund", SUPPORT.topics).label, "Refund");
  assert.equal(topicFrom("chat", SUPPORT.topics), null);
  assert.equal(topicFrom(null, SUPPORT.topics), null);
});

test("validation: the brief's cases, and the reference code only counts for questions", () => {
  assert.deepEqual(validate(fields(), SUPPORT).errors, {});
  assert.equal(validate(fields(), SUPPORT).clean.ref, "#B2C-0217");
  assert.deepEqual(validate(fields({ email: "ahmed@gmial" }), SUPPORT).errors, { email: true });
  assert.deepEqual(validate(fields({ message: "Help pls" }), SUPPORT).errors, { message: "short" });
  assert.deepEqual(validate(fields({ message: "x".repeat(2001) }), SUPPORT).errors, { message: "long" });
  assert.deepEqual(validate(fields({ message: "x".repeat(2000) }), SUPPORT).errors, {});
  assert.deepEqual(validate(fields({ ref: "nope" }), SUPPORT).errors, { ref: true });
  assert.equal(validate(fields({ topic: "refund", ref: "nope" }), SUPPORT).clean.ref, null);
  assert.deepEqual(validate(fields({ topic: "chat" }), SUPPORT).errors, { topic: true });
});

test("the reply promise can't sound faster than we can keep, and the FAQ says the same", () => {
  assert.equal(replyPromiseProblem(SUPPORT.replyPromise), null);
  assert.equal(replyPromiseProblem("within 24 hours"), "hour");
  assert.equal(replyPromiseProblem("in minutes"), "minute");
  assert.equal(replyPromiseProblem("24/7"), "24/7");
  assert.ok(SUPPORT_TEXT.includes(SUPPORT.replyPromise), "the landing FAQ uses the same promise");
  assert.equal(SUPPORT_EMAIL, SUPPORT.email, "the landing FAQ uses the same address");
});

const deps = (overrides = {}) => {
  const sent = [];
  return {
    sent,
    deps: {
      support: SUPPORT,
      ip: "1.2.3.4",
      now: Date.now(),
      appVersion: "test",
      limiter: createLimiter(),
      send: async (email) => void sent.push(email),
      ...overrides,
    },
  };
};

test("a good message is sent to support, replying to the learner, with the topic and code in the subject", async () => {
  const { sent, deps: d } = deps();
  assert.deepEqual(await processContact(fields(), d), { status: "sent", masked: "a***@gmail.com" });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, SUPPORT.email);
  assert.equal(sent[0].replyTo, "ahmed@gmail.com");
  assert.equal(sent[0].subject, "[Readyline] A question or answer · #B2C-0217");
  assert.match(sent[0].text, /Topic: A question or answer\nEmail: ahmed@gmail\.com\nReference: #B2C-0217\n/);
});

test("the honeypot pretends success and sends nothing", async () => {
  let spam = 0;
  const { sent, deps: d } = deps({ onSpam: () => (spam += 1) });
  assert.equal((await processContact(fields({ website: "http://spam" }), d)).status, "sent");
  assert.equal(sent.length, 0);
  assert.equal(spam, 1);
});

test("the server re-validates and strips line breaks from header fields", async () => {
  const { sent, deps: d } = deps();
  assert.deepEqual(await processContact(fields({ email: "ahmed@gmial" }), d), { status: "invalid", errors: { email: true } });
  await processContact(fields({ email: "a@b.co\r\nBcc: x@y.z", ref: "b2c\r\n0217" }), d);
  assert.equal(sent.length, 0, "an email with a header in it is not valid");
  await processContact(fields({ ref: "b2c0217\r\n" }), d);
  assert.doesNotMatch(sent[0].subject, /[\r\n]/);
});

test("five sends an hour per email address, then too many", async () => {
  const { sent, deps: d } = deps();
  for (let i = 0; i < 5; i += 1) assert.equal((await processContact(fields(), d)).status, "sent");
  assert.equal((await processContact(fields(), d)).status, "limited");
  assert.equal((await processContact(fields({ email: "other@gmail.com" }), d)).status, "sent");
  assert.equal((await processContact(fields(), { ...d, now: d.now + 3_600_001 })).status, "sent");
  assert.equal(sent.length, 7);
});

test("a provider error or a timeout is a failure", async () => {
  const { deps: d } = deps({ send: async () => Promise.reject(new Error("down")) });
  assert.equal((await processContact(fields(), d)).status, "failed");
  const slow = deps({ support: { ...SUPPORT, timeoutMs: 20 }, send: () => new Promise((done) => setTimeout(done, 200)) });
  assert.equal((await processContact(fields(), slow.deps)).status, "failed");
});

test("the count's live region speaks only when a line is crossed", async () => {
  const { crossing } = await import("../src/components/contact/rules.ts");
  assert.equal(crossing(10, 11, 2000), null);
  assert.equal(crossing(1899, 1900, 2000), "100 characters left.");
  assert.equal(crossing(1900, 1950, 2000), null);
  assert.equal(crossing(1999, 2000, 2000), "You've reached 2000 characters.");
  assert.equal(crossing(2000, 2140, 2000), "Over 2000 characters. Shorten your message to send it.");
  assert.equal(crossing(2140, 1990, 2000), "Back under 2000 characters.");
  assert.equal(crossing(1950, 10, 2000), null);
});

test("an email is one plain address, at most 254 characters", () => {
  assert.equal(isEmail("x,evil@a.com"), false);
  assert.equal(isEmail("Bob<evil@a.com>"), false);
  assert.equal(isEmail("a;b@c.co"), false);
  assert.equal(isEmail(`${"a".repeat(250)}@b.co`), false);
  assert.equal(isEmail("first.last+tag@mail.example.co.uk"), true);
});

test("a total hourly cap stops a bot that rotates addresses and emails", async () => {
  const { sent, deps: d } = deps({ support: { ...SUPPORT, rateLimit: { ...SUPPORT.rateLimit, totalPerHour: 3 } } });
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await processContact(fields({ email: `bot${i}@x.co` }), { ...d, ip: `9.9.9.${i}` })).status, "sent");
  }
  assert.equal((await processContact(fields({ email: "bot9@x.co" }), { ...d, ip: "9.9.9.9" })).status, "limited");
  assert.equal(sent.length, 3);
});
