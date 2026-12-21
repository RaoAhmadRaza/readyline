import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  checkAgainstExam,
  countWords,
  draftWarning,
  metaLine,
  parseGuideFile,
  readingMinutes,
  byWeight,
} from "../src/components/guide/content.ts";
import { guideView } from "../src/components/guide/personalise.ts";

const load = (exam) =>
  byWeight(
    readdirSync(`content/guide/${exam}`)
      .filter((file) => file.endsWith(".md"))
      .map((file) => parseGuideFile(readFileSync(`content/guide/${exam}/${file}`, "utf8"), file)),
  );

const B2C_WEIGHTS = [
  { name: "Application development", weight: 53 },
  { name: "Data management using Business Manager", weight: 24 },
  { name: "Work with a B2C site", weight: 12 },
  { name: "Setup", weight: 11 },
];

const file = (head, body = "## One {#one}\n\nSome words here.\n") =>
  `---\nsection: s\ntitle: T\nweightPct: 10\napproxQuestions: 6\nsummary: "x"\nstatus: published\nlastChecked: 2026-12-12\nupdatedFor: null\norder: 1\n${head}---\n${body}`;

test("the sample B2C guide counts 35 topics across 4 sections, largest first", () => {
  const sections = load("b2c-commerce-developer");
  assert.deepEqual(
    sections.map(({ title, topics }) => [title, topics.length]),
    [
      ["Application development", 11],
      ["Data management using Business Manager", 9],
      ["Work with a B2C site", 8],
      ["Setup", 7],
    ],
  );
  assert.equal(metaLine(sections), "4 sections · 35 topics · last checked 12 Dec 2026");
  assert.deepEqual(sections[0].topics[0], { title: "Controllers and routes", slug: "controllers-and-routes" });
  assert.equal(sections[1].updatedFor, "Winter '27");
});

test("reading time is ceil(words / 220), at least a minute", () => {
  assert.equal(countWords("## Heading {#heading}\n\nOne `two` three-four **five**."), 6);
  assert.equal(readingMinutes(0), 1);
  assert.equal(readingMinutes(220), 1);
  assert.equal(readingMinutes(221), 2);
  assert.equal(readingMinutes(8800), 40);
  const section = parseGuideFile(file("", `## A {#a}\n\n${"word ".repeat(439)}\n`), "f");
  assert.equal(section.words, 440);
  assert.equal(section.minutes, 2);
});

test("the build fails when a weight or question count differs from the exam data", () => {
  const sections = load("b2c-commerce-developer");
  assert.doesNotThrow(() => checkAgainstExam(sections, B2C_WEIGHTS, 60));
  const drifted = B2C_WEIGHTS.map((s) => (s.name === "Setup" ? { ...s, weight: 12 } : s));
  assert.throws(() => checkAgainstExam(sections, drifted, 60), /"Setup" has weightPct 11, the exam data says 12/);
  assert.throws(() => checkAgainstExam(sections.slice(1), B2C_WEIGHTS, 60), /no section file for "Application development"/);
  const wrongCount = sections.map((s) => (s.title === "Setup" ? { ...s, approxQuestions: 9 } : s));
  assert.throws(() => checkAgainstExam(wrongCount, B2C_WEIGHTS, 60), /approxQuestions 9/);
});

test("a broken section file fails with its name", () => {
  assert.throws(() => parseGuideFile("no frontmatter", "bad.md"), /bad\.md: missing/);
  assert.throws(() => parseGuideFile(file("").replace("status: published", "status: live"), "bad.md"), /"status"/);
  assert.throws(() => parseGuideFile(file("", "Just text.\n"), "bad.md"), /needs "## Title \{#slug\}" topics/);
  assert.throws(() => parseGuideFile(file("", "## A {#a}\n## B {#a}\n"), "bad.md"), /share an id/);
});

test("drafts produce a build warning; the Sales guide is all coming soon", () => {
  const b2c = load("b2c-commerce-developer");
  const sales = load("agentforce-sales-consultant");
  assert.ok(sales.every(({ status, topics }) => status === "coming-soon" && topics.length === 0));
  assert.equal(metaLine(sales), "5 sections");
  assert.match(draftWarning([{ exam: "b2c", sections: b2c }]), /^\[guide\] 4 guide sections are drafts/);
  assert.equal(draftWarning([{ exam: "sales", sections: sales }]), null);
});

// ---------- personalisation (screen 6's points-at-risk rule)

const SIZES = [
  { slug: "application-development", name: "Application development", questions: 32 },
  { slug: "data-management", name: "Data management using Business Manager", questions: 14 },
  { slug: "work-with-a-b2c-site", name: "Work with a B2C site", questions: 7 },
  { slug: "setup", name: "Setup", questions: 7 },
];
const SECTION = { app: "application-development", data: "data-management", site: "work-with-a-b2c-site", setup: "setup" };
const PLAN = ["site", "app", "data", "app", "setup", "app", "data", "app", "data", "app"];
const ORDER = PLAN.map((_, i) => `q${i}`);
const SECTION_OF = Object.fromEntries(ORDER.map((id, i) => [id, SECTION[PLAN[i]]]));

const session = (wrong, extra = {}) =>
  JSON.stringify({
    exam: "b2c",
    status: "finished",
    order: ORDER,
    answers: Object.fromEntries(ORDER.map((id, i) => [id, { correct: !wrong.includes(i) }])),
    ...extra,
  });

test("a finished check gives ≈13 / ≈5 / 0 / ≈7 and starts with Application development", () => {
  const view = guideView(session([1, 2, 3, 4]), "b2c", SECTION_OF, SIZES);
  assert.deepEqual(view, {
    top: { slug: "application-development", name: "Application development", n: 13 },
    risk: { "application-development": 13, setup: 7, "data-management": 5, "work-with-a-b2c-site": 0 },
  });
});

test("ties go to the larger section; all right means no starting point", () => {
  // App 1 of 5 wrong (6.4), Setup 1 of 1 wrong (7): Setup first.
  assert.equal(guideView(session([1, 4]), "b2c", SECTION_OF, SIZES).top.slug, "setup");
  // Site 1/1 and Setup 1/1 both 7: Site comes first in exam order and is the same size, so the stable sort keeps it.
  assert.equal(guideView(session([0, 4]), "b2c", SECTION_OF, SIZES).top.slug, "work-with-a-b2c-site");
  const perfect = guideView(session([]), "b2c", SECTION_OF, SIZES);
  assert.equal(perfect.top, null);
  assert.equal(perfect.risk.setup, 0);
});

test("no result unless a finished check for this exam with every answer", () => {
  assert.equal(guideView(null, "b2c", SECTION_OF, SIZES), null);
  assert.equal(guideView("{not json", "b2c", SECTION_OF, SIZES), null);
  assert.equal(guideView(session([1], { status: "in_progress" }), "b2c", SECTION_OF, SIZES), null);
  assert.equal(guideView(session([1], { exam: "other" }), "b2c", SECTION_OF, SIZES), null);
  assert.equal(guideView(session([1], { order: ORDER.slice(1) }), "b2c", SECTION_OF, SIZES), null);
  assert.equal(guideView(session([1], { answers: { q0: { correct: true } } }), "b2c", SECTION_OF, SIZES), null);
  // Sections that aren't published yet get no tag.
  assert.equal(guideView(session([1]), "b2c", SECTION_OF, SIZES.slice(0, 1)).risk.setup, undefined);
});

test("a # inside quotes is text; after a plain value it starts a comment", () => {
  const section = parseGuideFile(file("").replace('summary: "x"', 'summary: "Fix issue #12 and more"').replace("order: 1", "order: 1   # fallback"), "f");
  assert.equal(section.summary, "Fix issue #12 and more");
  assert.equal(section.order, 1);
});
