// A finished mock, question by question, for looking back and the gap report (27). Server only. Nothing here answers
// before the mock is finished: findResult() decides that, as for the result page.
import "server-only";
import { accessUntil } from "@/components/checkout/logic";
import type { ReviewQuestion, ReviewRow } from "@/components/look-back/types";
import type { LostMark } from "@/components/gap-report/logic";
import { practiceHref, sectionSlug } from "@/components/home-screen/logic";
import { dayMonth, type ResultFacts } from "@/components/mock-result/logic";
import { isValidAnswer } from "@/components/question/logic";
import type { CheckResult } from "@/components/question/types";
import { CORRECTIONS } from "@/data/corrections";
import type { ExamPageData } from "@/data/exams/types";
import type { MockResult } from "@/lib/strength";
import { lastAccess } from "@/mocks/checkout/orders";
import { score } from "@/mocks/verdict";
import { mockItems, SAMPLE } from "./bank";
import { dayFor, SAMPLE_LEARNER, type Learner } from "./history";
import { answerKey, serve, type MockItem, type ServedQuestion } from "./logic";
import { findResult } from "./results";
import { getAttempt, sampleAnswer, type MockAttempt } from "./store";
import { topicFor } from "./topics";

type Correction = { ref: string; date: string; rescored: boolean };

/** What the learner saw and chose. */
type Sheet = {
  items: readonly MockItem[];
  served: readonly ServedQuestion[];
  selected: (n: number) => string[];
  isFlagged: (n: number) => boolean;
  corrections: readonly Correction[];
};

export type Review = {
  facts: ResultFacts;
  /** The ISO date the learner's access ended. From then on no question may be shown. */
  endedOn: string | null;
  rows: ReviewRow[];
  question: (n: number) => ReviewQuestion;
  /** One entry for each lost mark. It holds no question. */
  lost: LostMark[];
};

export type FoundReview = { isFinished: false; mockUrl: string } | { isFinished: true; n: number; load: () => Promise<Review> };

const sheetOf = (attempt: MockAttempt): Sheet => ({
  items: mockItems(attempt.exam),
  served: attempt.served,
  selected: (n) => attempt.answers[n]?.value ?? [],
  isFlagged: (n) => attempt.flags[n]?.value ?? false,
  corrections: CORRECTIONS,
});

// ---- The samples of screen 26 have marks and no answers. These answers give exactly those marks. ----

function standIn(name: string, { sections }: MockResult): Sheet {
  const items = mockItems();
  const served = serve(items, name);
  const lostIn2 = [...SAMPLE.wrong, ...SAMPLE.blank];
  const isLostIn2 = ({ n }: MockItem) => Number(lostIn2.includes(n));
  const lost = Object.entries(sections).flatMap(([section, { right, of }]) =>
    items
      .filter((item) => item.section === section)
      .toSorted((a, b) => isLostIn2(b) - isLostIn2(a))
      .slice(0, of - right)
      .map(({ n }) => n),
  );
  return {
    items,
    served,
    selected: (n) => (lost.includes(n) && SAMPLE.blank.includes(n) ? [] : sampleAnswer(items[n - 1], served[n - 1], !lost.includes(n))),
    isFlagged: (n) => name !== "sample-no-flags" && SAMPLE.flagged.includes(n),
    corrections: name === "sample-corrected" ? [{ ref: items[10].ref, date: "2027-01-20", rescored: true }] : [],
  };
}

function endedOn(account: Learner, exam: string, name: string, today: string) {
  // No purchase closes nothing: only a development sample can be opened without one.
  const until = name === "sample-ended" ? accessUntil(SAMPLE_LEARNER.paidOn) : lastAccess(account, exam)?.until;
  return until && today > until ? until : null;
}

/** The same rule for the mock's own questions: a finished mock sends none once access has ended. */
export const isClosed = (account: Learner, { exam, id, result }: MockAttempt) => Boolean(result && endedOn(account, exam, id, dayFor(account, exam)));

function verdictOf(line: string, selected: string[], choose = 1) {
  return selected.length === 0 ? `You left this blank. ${line}` : `You chose only ${selected.length} of ${choose}, so this counts as blank. ${line}`;
}

function reviewOf(exam: ExamPageData, facts: ResultFacts, sheet: Sheet, ended: string | null): Review {
  const shown = facts.mocks.at(-1)!;
  const sectionOf = (item: MockItem) => exam.sections.find(({ name }) => name === item.section)!;

  function check(n: number) {
    const { question } = sheet.served[n - 1];
    const selected = sheet.selected(n);
    const isBlank = !isValidAnswer(selected, question);
    const checked: CheckResult = score(question, answerKey(sheet.items[n - 1], sheet.served[n - 1]), { selected, dontKnow: isBlank });
    const state: ReviewRow["state"] = isBlank ? "blank" : checked.correct ? "right" : "wrong";
    return { selected, isBlank, state, result: isBlank ? { ...checked, verdict: verdictOf(checked.verdict, selected, question.choose) } : checked };
  }

  const rows = sheet.items.map((item): ReviewRow => ({
    n: item.n,
    state: check(item.n).state,
    isFlagged: sheet.isFlagged(item.n),
    section: sectionSlug(sectionOf(item)),
    text: item.text,
  }));

  function question(n: number): ReviewQuestion {
    const item = sheet.items[n - 1];
    const section = sectionOf(item);
    const topic = topicFor(exam.slug, n);
    const { selected, isBlank, state, result } = check(n);
    const practice = practiceHref(exam, section.name);
    const correction = sheet.corrections.find(({ ref, date }) => ref === item.ref && date >= shown.date);
    return {
      n,
      question: sheet.served[n - 1].question,
      selected,
      isBlank,
      result: { ...result, guide: { title: topic?.title ?? section.name, href: topic ? `${section.guideHref}#${topic.id}` : section.guideHref } },
      practise: state === "right" ? null : topic ? { label: "Practise this topic", href: `${practice}&topic=${topic.id}` } : { label: "Practise this section", href: practice },
      corrected: correction ? { on: dayMonth(correction.date, facts.today), isRescored: correction.rescored } : null,
    };
  }

  const lost = rows.filter(({ state }) => state !== "right").map(({ n }): LostMark => ({ section: sheet.items[n - 1].section, topic: topicFor(exam.slug, n) }));
  return { facts, endedOn: ended, rows, question, lost };
}

/** Null for an attempt that doesn't exist, belongs to someone else or is for another exam. */
export function findReview(account: Learner, exam: ExamPageData, id: string): FoundReview | null {
  const found = findResult(account, exam, id);
  if (!found?.isFinished) return found;
  return {
    isFinished: true,
    n: found.n,
    load: async () => {
      const facts = await found.load();
      const attempt = getAttempt(id, account.id);
      const sheet = attempt ? sheetOf(attempt) : standIn(id, facts.mocks.at(-1)!);
      return reviewOf(exam, facts, sheet, endedOn(account, exam.slug, id, facts.today));
    },
  };
}

// ---- "sample-failed" also refuses each question twice: once while it is fetched ahead, once when it is opened. ----

const holder = globalThis as typeof globalThis & { __rlReviewFailed?: Map<string, number> };
const failures = (holder.__rlReviewFailed ??= new Map());

export function failsAsSample(account: Pick<Learner, "id">, id: string, n: number) {
  if (id !== "sample-failed") return false;
  const key = `${account.id}:${n}`;
  const count = failures.get(key) ?? 0;
  failures.set(key, count + 1);
  return count < 2;
}
