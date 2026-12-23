// Screen 6 ("Points at risk"): the rule in src/lib/pointsAtRisk.ts, the check banks and the session parser.
import assert from "node:assert/strict";
import { test } from "node:test";
import { agentforceSalesConsultantCheck } from "../src/data/checks/agentforce-sales-consultant.ts";
import { b2cCommerceDeveloperCheck } from "../src/data/checks/b2c-commerce-developer.ts";
import { agentforceSalesConsultant } from "../src/data/exams/agentforce-sales-consultant.ts";
import { b2cCommerceDeveloper } from "../src/data/exams/b2c-commerce-developer.ts";
import { parseFinishedSession } from "../src/components/result/session.ts";
import {
  atRiskSum,
  dontKnowLine,
  estimateNote,
  isAbovePass,
  pointsAtRisk,
  resultSentence,
  totalAtRisk,
  totalLine,
} from "../src/lib/pointsAtRisk.ts";

const sectionsOf = (exam) => exam.sections.map(({ name, approx, weight }) => ({ section: name, examQuestions: approx, weightPct: weight }));
const B2C = sectionsOf(b2cCommerceDeveloper);
const APP = "Application development";
const DATA = "Data management using Business Manager";
const SITE = "Work with a B2C site";
const SETUP = "Setup";
const answers = (section, right, wrong, dontKnow = 0) => [
  ...Array.from({ length: right }, () => ({ section, correct: true, dontKnow: false })),
  ...Array.from({ length: wrong }, () => ({ section, correct: false, dontKnow: false })),
  ...Array.from({ length: dontKnow }, () => ({ section, correct: false, dontKnow: true })),
];
// The spec's example: 6 of 10, 3 "I don't know".
const EXAMPLE = [...answers(APP, 3, 1, 1), ...answers(SETUP, 0, 0, 1), ...answers(DATA, 2, 0, 1), ...answers(SITE, 1, 0)];

test("the spec's example: 13 / 7 / 5 / 0, total 25, ranked App dev, Setup, Data, Site", () => {
  const results = pointsAtRisk(B2C, EXAMPLE);
  assert.deepEqual(results.map(({ section, atRiskShown }) => [section, atRiskShown]), [[APP, 13], [SETUP, 7], [DATA, 5], [SITE, 0]]);
  assert.equal(results[0].atRisk, 12.8);
  assert.ok(Math.abs(results[2].atRisk - 14 / 3) < 1e-9);
  assert.equal(totalAtRisk(results), 25);
  assert.equal(EXAMPLE.filter(({ correct }) => correct).length, 6);
  assert.equal(EXAMPLE.filter(({ dontKnow }) => dontKnow).length, 3);
  assert.equal(resultSentence(results, 6, 10), "You got 6 of 10. Application development is costing you the most. Start there.");
  assert.equal(atRiskSum(results[0]), "32 exam questions × 40% wrong ≈ 13");
});

test("ties go to the larger section, then the exam data's order; sections not asked are left out", () => {
  const allWrong = [...answers(APP, 0, 5), ...answers(DATA, 0, 3), ...answers(SITE, 0, 1), ...answers(SETUP, 0, 1)];
  assert.deepEqual(pointsAtRisk(B2C, allWrong).map(({ section }) => section), [APP, DATA, SITE, SETUP]);
  const tied = [...answers(DATA, 1, 1), ...answers(SITE, 0, 1), ...answers(SETUP, 0, 1)]; // Data 7, Site 7, Setup 7
  assert.deepEqual(pointsAtRisk(B2C, tied).map(({ section }) => section), [DATA, SITE, SETUP]);
  assert.equal(pointsAtRisk(B2C, answers(SITE, 1, 0)).length, 1);
});

test("rounding: half up", () => {
  const [half] = pointsAtRisk([{ section: "X", examQuestions: 7, weightPct: 1 }], answers("X", 1, 1)); // 3.5
  assert.equal(half.atRiskShown, 4);
});

test("the above-pass line: B2C at a total of 21 or less, Sales at 16 or less", () => {
  assert.equal(isAbovePass(21, b2cCommerceDeveloper.passScore), true);
  assert.equal(isAbovePass(22, b2cCommerceDeveloper.passScore), false);
  assert.equal(isAbovePass(16, agentforceSalesConsultant.passScore), true);
  assert.equal(isAbovePass(17, agentforceSalesConsultant.passScore), false);
  assert.match(totalLine(21, 39).text, /^On these 10 questions you’d be above the pass mark/);
  assert.equal(totalLine(25, 39).text, "The pass mark is 39 of 60.");
});

test("sentence variants: 10 of 10, 0 of 10 and all 'I don't know'", () => {
  const perfect = pointsAtRisk(B2C, [...answers(APP, 5, 0), ...answers(DATA, 3, 0), ...answers(SITE, 1, 0), ...answers(SETUP, 1, 0)]);
  assert.equal(resultSentence(perfect, 10, 10), "You got 10 of 10. No section is losing marks on this check.");
  assert.equal(estimateNote(10, 10), "Ten questions can’t show you’re ready. A plan with practice and two mocks can.");
  assert.equal(totalAtRisk(perfect), 0);
  const blank = pointsAtRisk(B2C, [...answers(APP, 0, 0, 5), ...answers(DATA, 0, 0, 3), ...answers(SITE, 0, 0, 1), ...answers(SETUP, 0, 0, 1)]);
  assert.equal(resultSentence(blank, 0, 10), "That’s the starting line. Application development is where the most marks are, so start there.");
});

test("the 'I don't know' line: none, one, several", () => {
  assert.equal(dontKnowLine(0), "");
  assert.equal(dontKnowLine(1), "1 was ‘I don’t know’.");
  assert.equal(dontKnowLine(3), "3 were ‘I don’t know’.");
});

const BANKS = [
  [b2cCommerceDeveloper, b2cCommerceDeveloperCheck, { [APP]: 5, [DATA]: 3, [SITE]: 1, [SETUP]: 1 }],
  [agentforceSalesConsultant, agentforceSalesConsultantCheck, {
    "Sales lifecycle": 2, "Consulting and implementation strategies": 3, "Practical application": 2, "Data management": 2, "Predictive and generative AI": 1,
  }],
];

test("each check version has 10 questions, the brief's section counts, mixed sections and no answer data", () => {
  for (const [exam, bank, counts] of BANKS) {
    const version = bank.A;
    assert.equal(version.length, 10, exam.slug);
    const tally = {};
    for (const { section } of version) tally[section] = (tally[section] ?? 0) + 1;
    assert.deepEqual(tally, counts, exam.slug);
    for (const name of Object.keys(tally)) assert.ok(exam.sections.some((s) => s.name === name), name);
    version.slice(1).forEach(({ section }, i) => assert.notEqual(section, version[i].section, `${exam.slug}: questions ${i + 1} and ${i + 2} share a section`));
    for (const question of version) {
      assert.deepEqual(Object.keys(question).filter((k) => !["id", "ref", "section", "summary", "text", "mode", "options", "draft", "version"].includes(k)), []);
      for (const option of question.options) assert.deepEqual(Object.keys(option).filter((k) => !["id", "text", "isCode"].includes(k)), []);
    }
    assert.equal(new Set(version.map(({ id }) => id)).size, 10);
  }
});

const RESULT = { correct: true, dontKnow: false, correctOptionIds: ["o1"], verdict: "v", reasons: {}, source: { url: "#" }, guide: { href: "#" } };
const session = (extra = {}) => ({
  id: "s-1",
  exam: "b2c-commerce-developer",
  status: "finished",
  order: b2cCommerceDeveloperCheck.A.map(({ id }) => id),
  answers: Object.fromEntries(b2cCommerceDeveloperCheck.A.map(({ id }) => [id, { selected: ["o1"], dontKnow: false, correct: true, result: RESULT }])),
  ...extra,
});

test("a stored session is used only when finished, for this exam, complete and well formed", () => {
  const questions = b2cCommerceDeveloperCheck.A;
  const parsed = parseFinishedSession(session({ previousScore: 4 }), "b2c-commerce-developer", questions);
  assert.equal(parsed.items.length, 10);
  assert.equal(parsed.previousScore, 4);
  assert.equal(parsed.items[2].question.ref, "#B2C-0217");
  for (const bad of [
    session({ status: "in_progress" }),
    session({ exam: "agentforce-sales-consultant" }),
    session({ order: ["chk_unknown", ...session().order.slice(1)] }),
    session({ id: "../../x" }),
    session({ answers: { ...session().answers, chk_b2c_a01: { selected: ["o1"], dontKnow: false, correct: true, result: { verdict: "v" } } } }),
    null,
    "text",
  ]) {
    assert.equal(parseFinishedSession(bad, "b2c-commerce-developer", questions), null);
  }
  assert.equal(parseFinishedSession(session({ previousScore: 11 }), "b2c-commerce-developer", questions).previousScore, undefined);
});
