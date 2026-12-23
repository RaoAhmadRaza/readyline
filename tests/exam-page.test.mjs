import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import vm from "node:vm";
import { examJsonLd } from "../src/components/exam/jsonLd.ts";
import { agentforceSalesConsultant } from "../src/data/exams/agentforce-sales-consultant.ts";
import { b2cCommerceDeveloper } from "../src/data/exams/b2c-commerce-developer.ts";
import { buildFaq } from "../src/data/exams/faq.ts";
import { products } from "../src/data/products.ts";
import { redirects } from "../src/data/redirects.ts";

// deviceState.ts imports @/lib/progress; Node needs the alias spelled out.
registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier.startsWith("@/") ? new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href : specifier, context),
});
const { bannerScript, bannerState, parseDeviceState, stateScript } = await import("../src/components/exam/deviceState.ts");
const { deriveProgress, PROGRESS_TTL_DAYS } = await import("../src/lib/progress.ts");

const sources = [b2cCommerceDeveloper, agentforceSalesConsultant];
const exams = sources.map((source) => ({ ...source, faq: buildFaq(source) }));
const fact = (exam, label) => exam.facts.find((row) => row.label === label)?.value;
const passPercent = (exam) => Number(exam.chips.find((chip) => chip.startsWith("pass")).match(/\d+/)[0]);

test("section weights add up to 100, run largest first, and round to the stated question counts", () => {
  for (const exam of exams) {
    assert.equal(exam.sections.reduce((sum, { weight }) => sum + weight, 0), 100, exam.slug);
    assert.deepEqual(exam.sections.map((s) => s.weight), exam.sections.map((s) => s.weight).toSorted((a, b) => b - a));
    for (const section of exam.sections) assert.equal(section.approx, Math.round(section.weight * 0.6), section.name);
  }
});

test("the pass mark, the chips and the ready score agree", () => {
  for (const exam of exams) {
    const pass = passPercent(exam);
    assert.equal(fact(exam, "Pass mark"), `${pass}% (${Math.round((pass * 60) / 100)} of 60)`);
    assert.equal(exam.passScore, Math.round((pass * 60) / 100));
    // Ready means 10 points above the pass mark (product spec).
    assert.equal(exam.readyScore, Math.round(((pass + 10) * 60) / 100));
  }
});

test("the price matches the shop's product", () => {
  for (const exam of exams) {
    const product = products.find(({ slug }) => slug === exam.slug);
    assert.equal(exam.price.amount, product.price);
    assert.equal(exam.price.currency, product.currency);
  }
});

test("question 1 carries only public fields, never an answer", () => {
  const QUESTION_KEYS = ["choose", "code", "draft", "id", "mode", "options", "ref", "section", "text", "version"];
  for (const exam of exams) {
    for (const key of Object.keys(exam.question1)) assert.ok(QUESTION_KEYS.includes(key), `${exam.slug}: ${key}`);
    for (const option of exam.question1.options) {
      for (const key of Object.keys(option)) assert.ok(["id", "text", "isCode"].includes(key), `${exam.slug}: option ${key}`);
    }
  }
});

test("only verified facts are filled in; the Sales question 1 is marked draft", () => {
  assert.equal(fact(agentforceSalesConsultant, "Official name"), null);
  assert.equal(agentforceSalesConsultant.question1.draft, true);
  assert.equal(b2cCommerceDeveloper.question1.draft, undefined);
  for (const exam of exams) assert.equal(fact(exam, "Exam fee"), null);
});

test("FAQ answers are 1 to 3 sentences and the JSON-LD repeats them exactly", () => {
  for (const exam of exams) {
    assert.equal(exam.faq.length, 10);
    for (const { a } of exam.faq) {
      const sentences = a.split(/(?<=\.)\s+/).length;
      assert.ok(sentences >= 1 && sentences <= 3, a);
      assert.doesNotMatch(a, /undefined|null|TODO/);
    }
    const [breadcrumb, faqPage] = examJsonLd(exam, "https://example.test");
    assert.equal(breadcrumb["@type"], "BreadcrumbList");
    assert.equal(breadcrumb.itemListElement.at(-1).item, `https://example.test/exams/${exam.slug}`);
    assert.deepEqual(
      faqPage.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]),
      exam.faq.map(({ q, a }) => [q, a]),
    );
    assert.doesNotMatch(JSON.stringify(examJsonLd(exam, "")), /Rating|Review|offers|price/i);
  }
});

test("redirects are a list of source and destination pairs", () => {
  assert.ok(Array.isArray(redirects));
  for (const rule of redirects) assert.ok(rule.source.startsWith("/") && rule.destination.startsWith("/exams/"));
});

const SLUG = "b2c-commerce-developer";
const NOW = Date.UTC(2026, 11, 21, 12);
const DAY = 86400000;
const iso = (time) => new Date(time).toISOString();
const ORDER = Array.from({ length: 10 }, (_, i) => `q${i + 1}`);
const answers = (n, at = NOW - DAY) =>
  Object.fromEntries(ORDER.slice(0, n).map((id, i) => [id, { correct: i % 2 === 0, at: iso(at + i * 1000) }]));
const session = (extra) => ({ id: "s-1", exam: SLUG, order: ORDER, startedAt: iso(NOW - 2 * DAY), ...extra });

const RESULT = { correctOptionIds: ["o2"], verdict: "Correct.", reasons: {} };
const CHECKS = [
  null,
  "not json",
  session({ answers: answers(3), status: "in_progress" }),
  session({ answers: answers(10), status: "finished", topSection: "Setup" }),
  session({ answers: answers(3), status: "in_progress", exam: "other-exam" }),
  session({ answers: {}, status: "in_progress", startedAt: iso(NOW - 31 * DAY) }),
];
const PLANS = [null, { examDate: "2027-01-24", saved: false, createdAt: iso(NOW - DAY) }, { examDate: "2027-01-24", saved: true, createdAt: iso(NOW) }];

const asRaw = (value) => (value === null ? null : typeof value === "string" ? value : JSON.stringify(value));

/** Runs the pre-paint script against a fake page and fake storage, at NOW. */
function runStateScript(stored, dismissed = false) {
  const attributes = {};
  const removed = [];
  const window = {};
  const localStorage = { getItem: (key) => stored[key] ?? null, removeItem: (key) => removed.push(key) };
  const sessionStorage = { getItem: () => (dismissed ? "1" : null) };
  const script = { parentElement: { setAttribute: (key, value) => (attributes[key] = value) } };
  class FixedDate extends Date {
    static now = () => NOW;
  }
  vm.runInNewContext(stateScript(SLUG), { document: { currentScript: script }, localStorage, sessionStorage, window, Date: FixedDate });
  return { attributes, removed, progress: window.__RL_PROGRESS__ };
}

test("the pre-paint script and the React state agree on every combination of check and plan", () => {
  for (const check of CHECKS) {
    for (const plan of PLANS) {
      const stored = { [`rl:check:${SLUG}`]: asRaw(check), [`rl:plan:${SLUG}`]: asRaw(plan) };
      const derived = deriveProgress(SLUG, asRaw(check), asRaw(plan), NOW, PROGRESS_TTL_DAYS);
      const { attributes, removed, progress } = runStateScript(stored);
      const label = JSON.stringify({ check, plan }).slice(0, 200);
      assert.equal(attributes["data-rl-state"], bannerState(derived.progress), label);
      assert.deepEqual(JSON.parse(JSON.stringify(progress)), derived.progress, label);
      assert.deepEqual(removed, derived.expired ? [`rl:check:${SLUG}`, `rl:plan:${SLUG}`] : [], label);
    }
  }
});

test("a banner hidden this visit is marked before first paint", () => {
  assert.equal(runStateScript({}, true).attributes["data-rl-dismissed"], "");
  assert.equal(runStateScript({}).attributes["data-rl-dismissed"], undefined);
});

test("question 1 data is checked before use", () => {
  assert.deepEqual(parseDeviceState("{broken"), {});
  assert.deepEqual(parseDeviceState(JSON.stringify({ q1: { selected: "o2", dontKnow: false, result: RESULT } })), {});
  const good = { q1: { selected: ["o2"], dontKnow: false, result: RESULT } };
  assert.deepEqual(parseDeviceState(JSON.stringify({ ...good, extra: 1 })), good);
});

test("the banner script fills the banner from the pre-paint progress, as text", () => {
  const written = {};
  const element = (selector) => ({
    set textContent(value) {
      written[selector] = value;
    },
    setAttribute: (name, value) => (written[`${selector} ${name}`] = value),
    removeAttribute: (name) => (written[`${selector} ${name}`] = null),
  });
  const banner = { querySelectorAll: (selector) => [element(selector)] };
  const progress = deriveProgress(SLUG, asRaw(CHECKS[3]), null, NOW, PROGRESS_TTL_DAYS).progress;
  vm.runInNewContext(bannerScript(), { document: { currentScript: { previousElementSibling: banner } }, window: { __RL_PROGRESS__: progress } });
  assert.equal(written['[data-rl="score"]'], "5");
  assert.equal(written['[data-rl="top"]'], "Setup");
  assert.equal(written['[data-rl-href="result"] href'], `/exams/${SLUG}/check/result`);
});
