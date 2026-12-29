// The numbers in the free account's example (screen 24). Written here on purpose: the mock's own sample lives beside its
// questions and answers, and this page must never load those.
import { resultView } from "@/components/mock-result/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import type { ExamPageData } from "@/data/exams/types";
import type { MockResult } from "@/lib/strength";

const TOTAL = QUESTION_BANK.questionsPerMock;

export const EXAMPLE_MOCK = { n: 2, clock: "21:40", current: 23, flagged: [7, 14, 23, 27, 52], blank: [33, 46, 59] };
export const EXAMPLE_SQUARES = Array.from({ length: TOTAL }, (_, i) => i + 1);
/** The first option. A test proves that it is never the right one: this must not give Question 1 away. */
export const EXAMPLE_PICK = 0;

/** Right answers of mocks 1 and 2, in the order of the exam's sections. */
const RIGHTS: Record<string, [number[], number[]]> = {
  "b2c-commerce-developer": [[26, 10, 6, 4], [26, 11, 6, 4]],
  "agentforce-sales-consultant": [[14, 13, 11, 10, 4], [14, 13, 11, 10, 4]],
};

/** What the real result page would say about those two mocks. */
export function exampleResult(exam: ExamPageData) {
  const date = "2027-01-16";
  const mocks = RIGHTS[exam.slug].map(
    (rights, i): MockResult => ({
      n: i + 1,
      date,
      repeated: 0,
      right: rights.reduce((sum, right) => sum + right, 0),
      sections: Object.fromEntries(exam.sections.map(({ name, approx }, at) => [name, { right: rights[at], of: approx }])),
    }),
  );
  const { title, score, isReady } = resultView({ exam, mocks, attempt: "example", total: TOTAL, today: date, examDate: null, mocksLeft: 1, newerUrl: null });
  return { title, right: score.right, total: score.total, words: score.words, isReady };
}
