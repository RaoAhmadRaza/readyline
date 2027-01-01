import "./helpers/resolve-ts.mjs";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const { LEGAL, LEGAL_NAMES } = await import("../src/config/legal.ts");
const { PROCESSORS, DATA_SENDING_PACKAGES } = await import("../src/config/processors.ts");
const { STORAGE } = await import("../src/config/storage.ts");
const { EVENTS } = await import("../src/config/events.ts");
const { GUEST_TTL_DAYS } = await import("../src/config/guest.ts");
const { PRICING } = await import("../src/config/pricing.ts");
const { REFUNDS } = await import("../src/config/refunds.ts");
const { CHANGES } = await import("../content/legal/changes.ts");
const { PRIVACY_VALUES, TERMS_VALUES, COLLECT, COOKIE_SENTENCE } = await import("../src/components/legal/values.ts");
const { fillTemplate, frontmatter, splitSections } = await import("../src/components/trustpages/logic.ts");
const rules = await import("../src/components/legal/rules.ts");

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(path.join(ROOT, file), "utf8");

/** The filled "In plain words" lines of a page. */
function summaryOf(page, values) {
  const { body } = frontmatter(read(`content/legal/${page}.md`), page);
  const summary = splitSections(body).sections.find(({ id }) => id === "summary");
  return fillTemplate(summary.body, values, page);
}

/** Every source file, for the inventory scans. */
function sources(dir = path.join(ROOT, "src")) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    return /\.(ts|tsx)$/.test(name) ? [{ file: path.relative(ROOT, full).replaceAll(path.sep, "/"), text: readFileSync(full, "utf8") }] : [];
  });
}

// ---------------------------------------------------------------- summaries and values

test("the terms summary's numbers are the product's: 12 months, 14 days, two mocks", () => {
  const summary = summaryOf("terms", TERMS_VALUES);
  assert.equal(PRICING.accessMonths, 12);
  assert.match(summary, new RegExp(`Each exam you buy gives ${PRICING.accessMonths} months of access to that exam\\. Nothing renews\\.`));
  assert.match(summary, new RegExp(`Refunds: ${REFUNDS.windowDays} days, if you started fewer than two mocks\\.`));
  assert.equal(REFUNDS.mockLimit, 2);
  assert.match(summary, /not affiliated with Salesforce/);
  assert.match(summary, /never promise you will pass/);
});

test("the privacy page's guest retention is the continue banner's 30 days", () => {
  assert.equal(GUEST_TTL_DAYS, 30);
  assert.equal(LEGAL.retention.guestProgressDays, GUEST_TTL_DAYS);
  assert.equal(COLLECT[0].howLong, "On your device: 30 days after your last answer");
  // What our server keeps for a guest isn't decided: a chip, so launch waits for it.
  assert.equal(COLLECT[0].server.howLong, LEGAL.retention.guestOnServer);
  assert.equal(PRIVACY_VALUES.cookieSentence, COOKIE_SENTENCE);
});

test("the terms never promise a pass or a renewal", () => {
  const text = read("content/legal/terms.md") + read("content/legal/privacy.md");
  assert.doesNotMatch(text, /guarantee|pass guaranteed|auto-renew|subscription renews|by visiting this site/i);
  assert.equal(PRICING.renews, false);
});

// ---------------------------------------------------------------- open values and the launch gate

test("every open value is named and lists where it is set", () => {
  const open = rules.openLegal(LEGAL, LEGAL_NAMES);
  assert.ok(open.some(({ name }) => name === "Company legal name"));
  assert.ok(open.every(({ file }) => file === "src/config/legal.ts"));
  assert.throws(() => rules.openLegal({ ...LEGAL, extra: null }, LEGAL_NAMES), /"extra" is open but has no name/);
  assert.deepEqual(rules.openLegal({ a: "set", b: { c: 3 } }, {}), []);
});

test("an unchosen processor is open, and so is a missing storage region", () => {
  const open = rules.openProcessors(PROCESSORS);
  assert.ok(open.some(({ name }) => name === "Payment provider: which company"));
  assert.ok(open.some(({ name }) => name === "Vercel: where data is stored"));
  assert.deepEqual(rules.openProcessors([{ name: "Vercel", role: "Hosting", region: "EU", chosen: true, packages: [] }]), []);
});

test("launch needs every value, a review, and the reviewed text unchanged", () => {
  const open = [{ key: "governingLaw", name: "Governing law", file: "src/config/legal.ts" }];
  const ok = { privacy: "ok", terms: "ok" };
  assert.deepEqual(rules.launchProblems([], ok), []);
  assert.deepEqual(rules.launchProblems(open, ok), ["Governing law is not decided (src/config/legal.ts)"]);
  assert.match(rules.launchProblems([], { privacy: "changed", terms: "ok" })[0], /^\/privacy: the text changed after the review/);
  assert.match(rules.launchProblems([], { privacy: "ok", terms: "unreviewed" })[0], /no lawyer review/);
  const stand_in = [{ key: "rl:mock-session", where: "localStorage", purpose: "necessary", why: "", lifetime: "", isDevOnly: true }];
  assert.match(rules.launchProblems([], ok, stand_in)[0], /^rl:mock-session is a development stand-in/);
  assert.ok(STORAGE.some(({ isDevOnly }) => isDevOnly), "the mock session is marked, so launch waits for its removal");
});

test("review status: unreviewed, unrecorded, ok, changed", () => {
  assert.equal(rules.reviewStatus(null, undefined, "h"), "unreviewed");
  assert.equal(rules.reviewStatus("2027-01-10", undefined, "h"), "unrecorded");
  assert.equal(rules.reviewStatus("2027-01-10", { reviewedOn: "2026-12-01", hash: "h" }, "h"), "unrecorded");
  assert.equal(rules.reviewStatus("2027-01-10", { reviewedOn: "2027-01-10", hash: "h" }, "h"), "ok");
  assert.equal(rules.reviewStatus("2027-01-10", { reviewedOn: "2027-01-10", hash: "h" }, "edited"), "changed");
});

test("today's config can't launch: values are open and nothing is reviewed", () => {
  const open = [...rules.openLegal(LEGAL, LEGAL_NAMES), ...rules.openProcessors(PROCESSORS)];
  const problems = rules.launchProblems(open, { privacy: "unreviewed", terms: "unreviewed" });
  assert.ok(problems.length > 10);
});

test("cookie banner guard: tracking storage needs the banner switched on", () => {
  assert.equal(rules.cookieProblem(STORAGE, LEGAL.cookieBanner), null);
  const tracker = [...STORAGE, { key: "_ga", where: "Cookie", purpose: "analytics", why: "x", lifetime: "2 years" }];
  assert.match(rules.cookieProblem(tracker, { required: false, markets: [] }), /_ga is for analytics or marketing/);
  assert.equal(rules.cookieProblem(tracker, { required: true, markets: ["EU"] }), null);
});

test("last updated is the newest change for that page; the log reads newest first", () => {
  const log = [
    { date: "2026-12-21", page: "privacy", summary: "First version." },
    { date: "2027-02-01", page: "terms", summary: "Clearer refund link." },
    { date: "2027-01-05", page: "privacy", summary: "Named the email provider." },
  ];
  assert.equal(rules.lastUpdated(log, "privacy"), "2027-01-05");
  assert.deepEqual(rules.changesFor(log, "privacy").map(({ date }) => date), ["2027-01-05", "2026-12-21"]);
  assert.throws(() => rules.lastUpdated([], "terms"), /no entry for \/terms/);
  assert.ok(["privacy", "terms"].every((page) => CHANGES.some((change) => change.page === page)));
});

// ---------------------------------------------------------------- inventories generated from code

test("every track() call names an event in EVENTS", () => {
  const names = new Set(EVENTS.map(({ name }) => name));
  const calls = sources().flatMap(({ file, text }) => [...text.matchAll(/\btrack\(\s*["'`]([^"'`]+)["'`]/g)].map((m) => ({ file, name: m[1] })));
  const unknown = calls.filter(({ name }) => !names.has(name));
  assert.deepEqual(unknown, []);
});

test("no event collects an email, a name or free text", () => {
  assert.deepEqual(rules.personalFields(EVENTS), []);
  assert.deepEqual(rules.personalFields([{ name: "x", description: "", fields: ["exam", "email"] }]), ["x: email"]);
});

/** Any string that starts like one of our keys or cookies. */
const KEY_TOKEN = /["'`](rl:[a-z0-9_-]+(?::[a-z0-9_-]*)?|readyline:[a-z0-9_-]+|rl_[a-z0-9_]+)/g;

/** "rl:check:{exam}" covers "rl:check:" + anything. */
const covered = (token) =>
  STORAGE.some(({ key }) => {
    const fixed = key.replace(/\{[a-z]+\}$/, "");
    return key === token || (fixed !== key && token.startsWith(fixed) && token.length >= fixed.length);
  });

// Names with our storage prefixes that are browser events (dispatchEvent), not storage.
const NOT_STORAGE = new Set(["readyline:open-rule", "readyline:back-to-top", "rl:guide-checks-change" /* screen 10 */]);

test("every storage key and cookie the code uses is in STORAGE", () => {
  const found = sources()
    .filter(({ file }) => file !== "src/config/storage.ts")
    .flatMap(({ file, text }) => [...text.matchAll(KEY_TOKEN)].map((m) => ({ file, key: m[1] })))
    .filter(({ key }) => !NOT_STORAGE.has(key));
  assert.ok(found.length > 10, "the scan finds the keys");
  const missing = found.filter(({ key }) => !covered(key));
  assert.deepEqual(missing, []);
});

test("storage set with a literal key uses one of our prefixes", () => {
  const literal = sources().flatMap(({ file, text }) =>
    [...text.matchAll(/(?:localStorage|sessionStorage)\.setItem\(\s*["'`]([^"'`$]+)["'`]/g)].map((m) => ({ file, key: m[1] })),
  );
  assert.deepEqual(literal.filter(({ key }) => !covered(key)), []);
});

test("every SDK that sends data off our servers has a processor", () => {
  const pkg = JSON.parse(read("package.json"));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  const unlisted = deps.filter((dep) => DATA_SENDING_PACKAGES.includes(dep) && !PROCESSORS.some(({ packages }) => packages.includes(dep)));
  assert.deepEqual(unlisted, []);
});

// Rows for code on branches not merged into this one yet. Delete each line as its branch merges;
// the test below then insists the code really uses the key.
const ON_OTHER_BRANCHES = new Set([
  "rl:check:abandon-queue", // screen 2
  "rl:plan:{exam}", // screen 7
  "rl:plan-draft:{exam}", // screen 7
  "rl:banner-dismissed:{exam}", // screen 2
  "rl:result-intro-seen:{session}", // screen 6
  "rl:guide-checks:{exam}", // screen 10
  "rl:guide-answers:{exam}", // screen 10
  "rl:contact-sends", // screen 13
]);

test("every STORAGE row is used by the code (no stale rows)", () => {
  const code = sources().filter(({ file }) => file !== "src/config/storage.ts").map(({ text }) => text).join("\n");
  const stale = STORAGE.filter(({ key }) => !ON_OTHER_BRANCHES.has(key)).filter(({ key }) => !code.includes(key.replace(/\{[a-z]+\}$/, "")));
  assert.deepEqual(stale.map(({ key }) => key), []);
});
