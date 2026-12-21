// Pure rules behind /method, /corrections, /updates and /refunds.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  CORRECTIONS_PAGE,
  correctionsPage,
  countChanges,
  fillTemplate,
  frontmatter,
  groupByMonth,
  hashStatus,
  marksAtRisk,
  normaliseRef,
  numberWord,
  parseUpdate,
  passPctOf,
  readyScore,
  refMatches,
  resultsFigure,
  rss,
  splitSections,
} from "../src/components/trustpages/logic.ts";
import { READY } from "../src/config/ready.ts";
import { RULES, lint } from "../src/mocks/check/questionLint.ts";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("ref search: any spelling normalises to #B2C-0142, and matches exactly or by prefix", () => {
  for (const typed of ["b2c0142", "B2C-0142", "#b2c 0142", " #B2C–0142 "]) assert.equal(normaliseRef(typed), "#B2C-0142", typed);
  assert.equal(normaliseRef("afs12"), "#AFS-12");
  assert.equal(normaliseRef("b2c"), "#B2C");
  assert.equal(normaliseRef(""), "");
  assert.ok(refMatches("#B2C-0142", "b2c0142"));
  assert.ok(refMatches("#B2C-0142", "B2C-01"));
  assert.ok(refMatches("#B2C-0142", ""));
  assert.ok(!refMatches("#B2C-0142", "B2C-9999"));
  assert.ok(!refMatches("#B2C-0142", "AFS"));
});

test("ready line: the pass mark plus the margin, of 60 questions (B2C 45, Sales 50)", () => {
  const exams = read("src/data/exams.ts");
  const passes = [...exams.matchAll(/meta: "([^"]+)"/g)].map(([, meta]) => passPctOf(meta));
  assert.deepEqual(passes, [65, 73]);
  assert.deepEqual(passes.map((pass) => readyScore(60, pass, READY.marginPoints)), [45, 50]);
  assert.throws(() => passPctOf("60 q · 105 min"), /no pass mark/);
});

test("points at risk: the worked example (32 × 30% ≈ 10, 7 × 60% ≈ 4) comes from the exam weights", () => {
  const appDev = Math.round((60 * 53) / 100);
  const setup = Math.round((60 * 11) / 100);
  assert.deepEqual([appDev, setup], [32, 7]);
  assert.equal(marksAtRisk(appDev, 30), 10);
  assert.equal(marksAtRisk(setup, 60), 4);
});

test("results: nothing is shown below the threshold; at it, the share and the count", () => {
  const outcomes = (n, passed) => Array.from({ length: n }, (_, i) => ({ ready: true, passed: i < passed }));
  assert.equal(resultsFigure(outcomes(29, 29), 30), null);
  assert.equal(resultsFigure([...outcomes(29, 29), { ready: false, passed: true }], 30), null);
  assert.deepEqual(resultsFigure(outcomes(30, 27), 30), { passedPct: 90, answers: 30 });
});

test("content hash: a changed text under the same date fails; a new date asks to record", () => {
  const stored = { updated: "2026-12-12", hash: "aaa" };
  assert.equal(hashStatus(stored, { updated: "2026-12-12", hash: "aaa" }), "ok");
  assert.equal(hashStatus(stored, { updated: "2026-12-12", hash: "bbb" }), "fail");
  assert.equal(hashStatus(stored, { updated: "2026-12-20", hash: "bbb" }), "record");
  assert.equal(hashStatus(undefined, { updated: "2026-12-20", hash: "bbb" }), "record");
});

test("content hash: each trust page's recorded date is its current date (the build checks the text itself)", () => {
  const hashes = JSON.parse(read("content/.trust-hashes.json"));
  for (const name of ["method", "refunds"]) {
    const { updated } = frontmatter(read(`content/trust/${name}.md`), name).data;
    assert.equal(hashes[name]?.updated, updated, `${name}: run TRUST_RECORD=1 npm run build after bumping "updated"`);
    assert.match(hashes[name].hash, /^[0-9a-f]{64}$/);
  }
});

test("content files: a heading without an id and an unreadable frontmatter line fail loudly", () => {
  assert.throws(() => splitSections("## Fine {#fine}\n\nText.\n\n## No id\n\nMore."), /needs an id/);
  assert.throws(() => frontmatter("---\nguide-topics: []\n---\n", "x.md"), /can't read the frontmatter line/);
  assert.throws(() => frontmatter("---\ntitle: Fixed #B2C-0217\n---\n", "x.md"), /"title" is not valid/);
  assert.equal(frontmatter('---\ntitle: "Fixed #B2C-0217"\n---\n', "x.md").data.title, "Fixed #B2C-0217");
});

test("templates: config values go in; an unknown name fails the build", () => {
  assert.equal(fillTemplate("Within {windowDays} days.", { windowDays: 14 }, "x"), "Within 14 days.");
  assert.throws(() => fillTemplate("{nope}", {}, "refunds.md"), /refunds\.md: no value for \{nope\}/);
  assert.equal(numberWord(2), "two");
  assert.equal(numberWord(14), "14");
});

test("sections: '## Title {#id}' splits the body; text before the first is the intro", () => {
  const { intro, sections } = splitSections("Hello.\n\n## The rule {#rule}\n\nA.\n\n## How to ask {#ask}\n\nB.");
  assert.equal(intro, "Hello.");
  assert.deepEqual(sections, [
    { id: "rule", title: "The rule", body: "A." },
    { id: "ask", title: "How to ask", body: "B." },
  ]);
});

test("the method and refunds files have every section the brief names, in order", () => {
  const ids = (name) => splitSections(frontmatter(read(`content/trust/${name}.md`), name).body).sections.map(({ id }) => id);
  assert.deepEqual(ids("method"), ["who", "steps", "checks", "original", "points-at-risk", "reviews", "plan", "ready", "pools", "results"]);
  assert.deepEqual(ids("refunds"), ["rule", "ask", "how-long", "access", "outside"]);
});

test("corrections: filtered, newest first, 50 a page", () => {
  const rows = Array.from({ length: 120 }, (_, i) => ({
    date: `2026-${String(1 + (i % 12)).padStart(2, "0")}-01`,
    ref: `#${i % 2 ? "AFS" : "B2C"}-${String(i).padStart(4, "0")}`,
    exam: i % 2 ? "afs" : "b2c",
  }));
  const first = correctionsPage(rows, { page: 1 });
  assert.equal(first.total, 120);
  assert.equal(first.items.length, CORRECTIONS_PAGE);
  assert.ok(first.items.every((row, i) => i === 0 || first.items[i - 1].date >= row.date));
  assert.equal(correctionsPage(rows, { page: 3 }).items.length, 20);
  assert.equal(correctionsPage(rows, { exam: "afs", page: 1 }).total, 60);
  assert.deepEqual(correctionsPage(rows, { q: "b2c0010", page: 1 }).items.map(({ ref }) => ref), ["#B2C-0010"]);
});

test("corrections fixture: three complete rows, grouped by month", () => {
  const rows = JSON.parse(read("fixtures/corrections.sample.json"));
  assert.equal(rows.length, 3);
  assert.deepEqual(groupByMonth(rows).map(({ title }) => title), ["December 2026", "November 2026"]);
});

test("updates: counts come from the change log, once per question and kind, inside the dates", () => {
  const log = [
    { date: "2026-11-20", exam: "b2c", ref: "#B2C-0001", kind: "rechecked" },
    { date: "2026-11-21", exam: "b2c", ref: "#B2C-0001", kind: "rechecked" },
    { date: "2026-11-21", exam: "b2c", ref: "#B2C-0002", kind: "updated" },
    { date: "2026-11-21", exam: "afs", ref: "#AFS-0002", kind: "added" },
    { date: "2026-12-30", exam: "b2c", ref: "#B2C-0003", kind: "retired" },
  ];
  assert.deepEqual(countChanges(log, "b2c", "2026-11-01", "2026-12-02"), { rechecked: 1, updated: 1, retired: 0, added: 0 });
  assert.deepEqual(countChanges(log, "all", "2026-11-01", "2026-12-31"), { rechecked: 1, updated: 1, retired: 1, added: 1 });
});

test("update files: named by date, with the fields each kind needs; the samples ship as drafts", () => {
  const folder = new URL("../content/updates/", import.meta.url);
  const entries = readdirSync(folder).map((file) => parseUpdate(readFileSync(new URL(file, folder), "utf8"), file));
  assert.ok(entries.length >= 2);
  assert.ok(entries.every(({ draft }) => draft), "sample entries stay drafts until they are real");
  assert.throws(() => parseUpdate("---\ndate: 2026-12-01\nexam: all\ntitle: \"x\"\nkind: rules\n---\nNo reason.", "2026-12-01-x.md"), /Why:/);
  assert.throws(() => parseUpdate("---\ndate: 2026-12-02\nexam: all\ntitle: \"x\"\nkind: content\n---\n", "2026-12-01-x.md"), /match the file name/);
});

test("RSS: valid 2.0 with escaped text", () => {
  const xml = rss([{ slug: "2026-12-12-a", date: "2026-12-12", title: "Ready line <changed> & why", description: "x" }], "https://r.example", "2026-12-12");
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0"><channel>/);
  assert.match(xml, /<title>Ready line &lt;changed&gt; &amp; why<\/title>/);
  assert.match(xml, /<pubDate>Sat, 12 Dec 2026 00:00:00 GMT<\/pubDate>/);
  assert.match(xml, /<\/channel><\/rss>\n$/);
});

test("question lint: the rules /method#checks lists all run, and catch what they say", () => {
  assert.deepEqual(RULES.map(({ id }) => id), ["reasons", "source", "spread", "longest", "near-copies"]);
  const item = (id, correctAt, text = `Question ${id} about ${id}`) => ({
    id,
    text,
    source: { url: "https://help.salesforce.com/x" },
    options: ["a", "b", "c", "d"].map((letter, i) => ({ text: letter, reason: "r", correct: i === correctAt || undefined })),
  });
  const alwaysB = Array.from({ length: 12 }, (_, i) => item(`q${i}`, 1));
  assert.ok(lint(alwaysB).some((problem) => problem.includes("position")), "always B must fail");
  const spread = Array.from({ length: 12 }, (_, i) => item(`q${i}`, i % 4));
  assert.deepEqual(lint(spread), []);
});
