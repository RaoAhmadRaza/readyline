import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { factsLine, lintTopic, parseSectionFile, placeOf } from "../src/components/guide-section/content.ts";
import { riskFor } from "../src/components/guide-section/risk.ts";

const HEAD = `---
section: application-development
title: Application development
weightPct: 53
approxQuestions: 32
summary: "SFRA."
status: published
lastChecked: 2026-12-12
updatedFor: null
order: 1
draft: true
---
`;

const PARTS = `
<Idea>One two three.</Idea>
<WhenToUse>- four</WhenToUse>
<MixUp>five</MixUp>
<WorkedExample file="a.js" lang="js">six<Steps>1. seven</Steps></WorkedExample>
<QuickCheck id="B2C-G014" />
<Sources checked="2026-12-12"><Source href="https://example.com">eight</Source></Sources>`;

const topic = (id, inner = PARTS, extra = "") => `<Topic id="${id}" title="Title ${id}"${extra}>${inner}\n</Topic>\n`;

test("a topic with all six parts in order passes the lint", () => {
  assert.equal(lintTopic(PARTS), null);
});

test("a Sales scenario stands in for the worked example", () => {
  assert.equal(lintTopic(PARTS.replace(/<WorkedExample[\s\S]*<\/WorkedExample>/, "<Scenario>A rep…</Scenario>")), null);
});

test("the lint names a missing part", () => {
  assert.match(lintTopic(PARTS.replace("<MixUp>five</MixUp>", "")), /missing <MixUp>/);
});

test("the lint catches parts out of order", () => {
  const swapped = PARTS.replace("<Idea>One two three.</Idea>\n<WhenToUse>- four</WhenToUse>", "<WhenToUse>- four</WhenToUse>\n<Idea>x</Idea>");
  assert.match(lintTopic(swapped), /out of order/);
});

test("a published topic that breaks the structure fails the build with the file and topic", () => {
  assert.throws(() => parseSectionFile(HEAD + topic("a", "<Idea>x</Idea>"), "x.mdx"), /x\.mdx: topic "a" missing/);
});

test("a broken file fails with its name", () => {
  assert.throws(() => parseSectionFile("no frontmatter", "bad.mdx"), /bad\.mdx: missing/);
  assert.throws(() => parseSectionFile(HEAD.replace("status: published", "status: live") + topic("a"), "bad.mdx"), /"status"/);
  assert.throws(() => parseSectionFile(HEAD + "Just text.", "bad.mdx"), /needs a published <Topic>/);
  assert.throws(() => parseSectionFile(HEAD + topic("a") + topic("a"), "bad.mdx"), /share an id/);
});

test("a # inside quotes is text; after a plain value it starts a comment", () => {
  const head = HEAD.replace('summary: "SFRA."', 'summary: "Fix issue #12 and more"').replace("order: 1", "order: 1   # fallback");
  const section = parseSectionFile(head + topic("a"), "x.mdx");
  assert.equal(section.summary, "Fix issue #12 and more");
  assert.equal(section.order, 1);
});

test("unwritten topics are skipped by the lint, the list and the counts", () => {
  const section = parseSectionFile(HEAD + topic("a") + topic("b", "<Idea>half done</Idea>", ' status="unwritten"'), "x.mdx");
  assert.deepEqual(
    section.topics.map(({ id }) => id),
    ["a"],
  );
  assert.match(factsLine(section, 60), /· 1 topic ·/);
});

test("topic ids must be unique slugs", () => {
  assert.throws(() => parseSectionFile(HEAD + topic("a") + topic("a"), "x.mdx"), /share an id/);
  assert.throws(() => parseSectionFile(HEAD + topic("Not A Slug"), "x.mdx"), /slug id/);
});

test("updated notes need a date and a release", () => {
  const section = parseSectionFile(HEAD + topic("a", PARTS, ` updated={{date:"2026-12-09", release:"Winter '27"}}`), "x.mdx");
  assert.deepEqual(section.topics[0].updated, { date: "2026-12-09", release: "Winter '27" });
  assert.throws(() => parseSectionFile(HEAD + topic("a", PARTS, ` updated={{date:"9 Dec"}}`), "x.mdx"), /updated needs/);
});

test("the facts line is computed from published topics", () => {
  const section = parseSectionFile(HEAD + topic("a") + topic("b"), "x.mdx");
  assert.equal(factsLine(section, 60), "53% of the exam · ≈ 32 of 60 questions · 2 topics · ≈ 1 min read · checked 12 Dec 2026");
});

const B2C = [
  { section: "setup", title: "Setup", weightPct: 11 },
  { section: "work-with-a-b2c-site", title: "Work with a B2C site", weightPct: 12 },
  { section: "data-management", title: "Data management using Business Manager", weightPct: 24 },
  { section: "application-development", title: "Application development", weightPct: 53 },
];

test("previous and next follow the official order and wrap around", () => {
  const last = placeOf("b2c-commerce-developer", "application-development", B2C);
  assert.equal(last.number, 4);
  assert.equal(last.total, 4);
  assert.equal(last.previous.slug, "data-management");
  assert.equal(last.previous.number, 3);
  assert.equal(last.next.slug, "setup");
  assert.equal(last.next.number, 1);
  assert.equal(placeOf("b2c-commerce-developer", "setup", B2C).previous.slug, "application-development");
});

test("unpublished sections are skipped by previous and next", () => {
  const place = placeOf("b2c-commerce-developer", "setup", B2C.filter(({ section }) => section !== "work-with-a-b2c-site"));
  assert.equal(place.next.slug, "data-management");
  assert.equal(place.next.number, 3);
});

test("the real guide files parse and every published topic passes the lint", () => {
  const folder = "content/guide/b2c-commerce-developer";
  const files = readdirSync(folder).filter((file) => file.endsWith(".mdx"));
  assert.ok(files.length >= 4);
  for (const file of files) {
    const section = parseSectionFile(readFileSync(`${folder}/${file}`, "utf8"), file);
    assert.ok(section.topics.length > 0, file);
  }
  const app = parseSectionFile(readFileSync(`${folder}/application-development.mdx`, "utf8"), "app");
  assert.equal(app.topics.length, 11);
  assert.equal(app.topics[0].id, "controllers-and-routes");
});

// ---------- Marks at risk for one section (screen 6's rule)

const ORDER = Array.from({ length: 10 }, (_, i) => `q${i}`);
const sectionOf = Object.fromEntries(ORDER.map((id, i) => [id, i < 6 ? "application-development" : "setup"]));
const finished = (wrong) =>
  JSON.stringify({
    exam: "b2c-commerce-developer",
    status: "finished",
    order: ORDER,
    answers: Object.fromEntries(ORDER.map((id) => [id, { correct: !wrong.includes(id) }])),
  });

test("marks at risk are the section's questions times its share of wrong answers", () => {
  // 3 of 6 application-development answers wrong: 32 × 3/6 = 16
  assert.equal(riskFor(finished(["q0", "q1", "q2"]), "b2c-commerce-developer", "application-development", sectionOf, 32), 16);
  assert.equal(riskFor(finished([]), "b2c-commerce-developer", "application-development", sectionOf, 32), 0);
});

test("no strip without a finished check, for another exam, or for a section the check didn't ask about", () => {
  const exam = "b2c-commerce-developer";
  assert.equal(riskFor(null, exam, "setup", sectionOf, 7), null);
  assert.equal(riskFor("{oops", exam, "setup", sectionOf, 7), null);
  assert.equal(riskFor(finished([]).replace('"finished"', '"in_progress"'), exam, "setup", sectionOf, 7), null);
  assert.equal(riskFor(finished([]), "agentforce-sales-consultant", "setup", sectionOf, 7), null);
  assert.equal(riskFor(finished([]), exam, "data-management", sectionOf, 14), null);
});
