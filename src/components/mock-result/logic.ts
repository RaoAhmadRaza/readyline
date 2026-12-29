// What the mock result page says. The answer and the rules come from lib/ready, the sections from lib/strength; this
// file adds the words around them. Pure, so the tests check every state without a browser.
import { pageHref, practiceHref } from "@/components/home-screen/logic";
import { daysBetween } from "@/components/plan/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import { READY } from "@/config/ready";
import type { ExamPageData } from "@/data/exams/types";
import { readyAnswer, type ReadyRule } from "@/lib/ready";
import { isUnderMinimum, latestMocks, percentOf, sectionStrength, sumSection, type MockResult } from "@/lib/strength";

export type ResultExam = Pick<ExamPageData, "slug" | "shortName" | "sections" | "passScore" | "readyScore">;

export type ResultFacts = {
  exam: ResultExam;
  /** Finished mocks up to the one shown, oldest first. */
  mocks: MockResult[];
  attempt: string;
  /** Questions in one mock. */
  total: number;
  /** ISO dates in the learner's time zone. */
  today: string;
  examDate: string | null;
  mocksLeft: number;
  /** The result of a mock finished after this one. */
  newerUrl: string | null;
};

export type RuleView = { key: ReadyRule["key"]; name: string; proof: string; status: "met" | "notYet" | "waiting" };
export type SectionView = { name: string; share: string; pct: number; isUnder: boolean; detail: string };
export type Action = { label: string; href: string };

export type ResultView = {
  label: string;
  isReady: boolean;
  /** The answer, split where it reads best on two lines. */
  title: [string, string];
  notes: string[];
  score: { right: number; total: number; pass: number; ready: number; words: string };
  rules: RuleView[];
  sections: SectionView[];
  sectionsNote: string | null;
  /** One line above the buttons. */
  lead: string | null;
  actions: Action[];
  lookBack: Action[];
};

const NOT_YET = "Not yet · ";

/** The four ready rules in words. The mock list (24) shows the same ones. */
export const ruleTexts = (readyScore: number): Record<ReadyRule["key"], string> => ({
  row: `Two mocks in a row at ${readyScore} or more`,
  unseen: "Both made of unseen questions",
  sections: `No section under ${READY.sectionMinPct}% over both mocks`,
  fresh: `Latest mock under ${READY.freshDays} days old`,
});

/** "17 January", with the year only when it isn't this one. */
export const dayMonth = (iso: string, today: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC", ...(iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) }).format(Date.parse(iso));

const distance = (gap: number, line: string) => (gap === 0 ? `exactly on the ${line}` : `${Math.abs(gap)} ${gap > 0 ? "above" : "below"} the ${line}`);

/** "8 above the pass mark, 2 above the ready line." */
export function scoreWords(right: number, { passScore, readyScore }: Pick<ResultExam, "passScore" | "readyScore">) {
  const words = `${distance(right - passScore, "pass mark")}, ${distance(right - readyScore, "ready line")}.`;
  return words[0].toUpperCase() + words.slice(1);
}

function splitTitle(sentence: string, isReady: boolean): [string, string] {
  const at = sentence.indexOf(isReady ? ", " : ". ") + 1;
  return [sentence.slice(0, at), sentence.slice(at + 1)];
}

function changeFrom(previous: MockResult | undefined, section: string, right: number) {
  const before = previous?.sections[section];
  if (!previous || !before) return "";
  const gap = right - before.right;
  return ` · ${gap === 0 ? "same as" : `${Math.abs(gap)} ${gap > 0 ? "more" : "fewer"} than`} mock ${previous.n}`;
}

/** The days between today and the exam, one mock a day, are fewer than the mocks still needed. Not on the exam day or after it. */
export function isTooSoon(today: string, examDate: string | null, mocksNeeded: number) {
  const days = examDate ? daysBetween(today, examDate) : 0;
  return days >= 1 && days - 1 < mocksNeeded;
}

export function resultView(facts: ResultFacts): ResultView {
  const { exam, mocks, attempt, total, today, examDate, mocksLeft, newerUrl } = facts;
  const shown = mocks.at(-1)!;
  const latest = latestMocks(mocks);
  const previous = mocks.at(-2);
  // An older result is a record: it is judged on the day that mock was finished.
  const answer = readyAnswer(mocks, exam, newerUrl ? shown.date : today)!;
  const ruleOf = (key: ReadyRule["key"]) => answer.rules.find((rule) => rule.key === key)!;
  const isGood = shown.right >= exam.readyScore;

  /** The section the third rule names, so the button and the sentence always mean the same one. */
  const weakest = exam.sections.find(({ name }) => ruleOf("sections").proof.replace(NOT_YET, "").startsWith(`${name} `));
  const isWeak = weakest !== undefined && !ruleOf("sections").isMet;
  const { rows } = sectionStrength([shown], exam.sections);
  const costliest = rows.toSorted((a, b) => b.of - b.right - (a.of - a.right))[0];
  const toPractise = !isGood ? costliest.section : isWeak ? weakest.name : rows[0].section;

  const isTooOldOnly = answer.rules.every(({ key, isMet }) => isMet === (key !== "fresh"));
  const canTakeMock = mocksLeft > 0;

  const names = ruleTexts(exam.readyScore);
  const rules = answer.rules.map(({ key, isMet, proof }): RuleView => {
    const words = proof.replace(NOT_YET, "");
    const needs = key === "sections" && isWeak ? `, needs ${Math.ceil((sumSection(latest, weakest.name).of * READY.sectionMinPct) / 100)}` : "";
    return {
      key,
      name: names[key],
      proof: key === "fresh" && newerUrl ? dayMonth(shown.date, today) : words + needs,
      status: isMet ? "met" : proof.startsWith(NOT_YET) ? "notYet" : "waiting",
    };
  });

  const sections = rows.map(({ section, right, of, pct, isUnder }): SectionView => ({
    name: section,
    share: `${exam.sections.find(({ name }) => name === section)!.weight}% of exam`,
    pct,
    isUnder,
    detail: `${right} of ${of}${changeFrom(previous, section, right)}`,
  }));

  // One section can be under the line here and above it over both mocks. Without this line the page contradicts itself.
  const split = previous && rows.find(({ section, isUnder }) => isUnder !== isUnderMinimum(sumSection(latest, section)));
  const both = split && sumSection(latest, split.section);
  const sectionsNote = split && both ? `The rule counts both mocks: ${split.section} is ${both.right} of ${both.of}, ${percentOf(both)}%.` : null;

  const notes: string[] = [];
  if (newerUrl) notes.push("You've finished a newer mock.");
  if (!isGood) notes.push(`${costliest.section} is costing you the most.`);
  if (isTooOldOnly) notes.push(`You were ready on ${dayMonth(shown.date, today)}.${canTakeMock ? " Take one more mock to be sure." : ""}`);

  const base = `/exams/${exam.slug}/mocks/${attempt}/result`;
  const practise = practiceHref(exam, toPractise);

  /** One next step, or the two honest choices when the exam comes first. */
  function nextStep(): Pick<ResultView, "lead" | "actions"> {
    if (newerUrl) return { lead: null, actions: [{ label: "See your latest result", href: newerUrl }] };
    if (answer.isReady) return { lead: null, actions: [{ label: "Get ready for exam day", href: pageHref(exam, "exam-day") }] };
    if (isTooSoon(today, examDate, isGood && ruleOf("unseen").isMet ? 1 : READY.mocksInRow)) {
      return {
        lead: `Your exam is on ${dayMonth(examDate!, today)}. That's too soon to get to ready.`,
        actions: [{ label: "Move my exam date", href: pageHref(exam, "my-plan") }, { label: "Make the best of the days left", href: practise }],
      };
    }
    const hasWeakSection = previous ? isWeak : rows.some(({ isUnder }) => isUnder);
    if (isGood && !hasWeakSection && canTakeMock) return { lead: null, actions: [{ label: "Take one more mock", href: pageHref(exam, "mocks") }] };
    return { lead: canTakeMock ? null : `You've used all ${QUESTION_BANK.mocks} mocks.`, actions: [{ label: `Practise ${toPractise}`, href: practise }] };
  }

  return {
    label: `${exam.shortName} · Mock ${shown.n}`,
    isReady: answer.isReady,
    title: splitTitle(answer.sentence, answer.isReady),
    notes,
    score: { right: shown.right, total, pass: exam.passScore, ready: exam.readyScore, words: scoreWords(shown.right, exam) },
    rules,
    sections,
    sectionsNote,
    ...nextStep(),
    lookBack: [
      { label: `See all ${total} questions`, href: `${base}/questions` },
      { label: "Gap report", href: `${base}/report` },
    ],
  };
}
