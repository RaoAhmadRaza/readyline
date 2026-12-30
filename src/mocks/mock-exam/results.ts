// The finished mock behind the result page (screen 26), and the samples that open each of its states. Server only.
import "server-only";
import type { ResultFacts } from "@/components/mock-result/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import type { ExamPageData } from "@/data/exams/types";
import type { MockResult } from "@/lib/strength";
import { sampleMocks } from "@/mocks/home";
import { SAMPLE } from "./bank";
import { mockHistory, type Learner } from "./history";
import { getAttempt, hasSample } from "./store";

export type FoundResult =
  | { isFinished: false; mockUrl: string }
  /** `load` may be slow or fail; everything else about the attempt is known at once. */
  | { isFinished: true; n: number; load: () => Promise<ResultFacts> };

// ---- One sample for each state: /exams/b2c-commerce-developer/mocks/<name>/result, on a development server only ----

const EXAM_DATE = "2027-01-24";
const LATE = "2027-02-02";
const SCORING_MS = 5000;
const holder = globalThis as typeof globalThis & { __rlResultFailed?: Set<string> };
/** Accounts that already saw "sample-failed" fail. */
const failedOnce = (holder.__rlResultFailed ??= new Set());

type Sample = Partial<ResultFacts> & { wait?: number; fails?: boolean };

function samplesFor(exam: ExamPageData): Record<string, Sample> {
  const [one, two, three] = sampleMocks(exam);
  const [below] = sampleMocks(exam, [{ n: 1, date: one.date, rights: [16, 9, 5, 5] }]);
  const [perfect] = sampleMocks(exam, [{ n: 2, date: two.date, rights: [32, 14, 7, 7] }]);
  const late = { mocks: [one, two, three], today: LATE, examDate: null };
  return {
    "sample-1": { mocks: [one] },
    "sample-2": { mocks: [one, two] },
    "sample-3": { mocks: [one, two, three] },
    "sample-below": { mocks: [below] },
    "sample-old": { ...late, mocksLeft: 1 },
    "sample-used": late,
    "sample-soon": { mocks: [one, { ...two, date: "2027-01-23" }] },
    "sample-earlier": { mocks: [one, two], today: three.date, newerUrl: `/exams/${exam.slug}/mocks/sample-3/result` },
    "sample-scoring": { mocks: [one, two], wait: SCORING_MS },
    "sample-failed": { mocks: [one, two], fails: true },
    // For looking back (27): review.ts holds the answers behind these.
    "sample-perfect": { mocks: [one, perfect] },
    "sample-no-flags": { mocks: [one, two] },
    "sample-ended": { mocks: [one, two], today: "2028-01-05" },
    "sample-corrected": { mocks: [one, two], today: "2027-01-20" },
  };
}

const factsOf = (exam: ExamPageData, attempt: string, mocks: MockResult[], rest: Partial<ResultFacts> = {}): ResultFacts => ({
  exam,
  mocks,
  attempt,
  total: QUESTION_BANK.questionsPerMock,
  today: mocks.at(-1)!.date,
  examDate: EXAM_DATE,
  mocksLeft: Math.max(0, QUESTION_BANK.mocks - mocks.length),
  newerUrl: null,
  ...rest,
});

function findSample(account: Learner, exam: ExamPageData, name: string): FoundResult | null {
  if (!hasSample() || exam.slug !== SAMPLE.exam) return null;
  const samples = samplesFor(exam);
  if (!Object.hasOwn(samples, name)) return null;
  const { wait = 0, fails, mocks = [], ...rest } = samples[name];
  return {
    isFinished: true,
    n: mocks.at(-1)!.n,
    load: async () => {
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (fails && !failedOnce.has(account.id)) {
        failedOnce.add(account.id);
        throw new Error("Sample: the result couldn't be read.");
      }
      return factsOf(exam, name, mocks, rest);
    },
  };
}

// ---- A mock the learner took ----

/** Null for an attempt that doesn't exist, belongs to someone else or is for another exam: they all look the same. */
export function findResult(account: Learner, exam: ExamPageData, id: string): FoundResult | null {
  const attempt = getAttempt(id, account.id);
  if (attempt && attempt.exam !== exam.slug) return null;
  // Only `result` says that it is finished, as in statusOf(): if the two disagreed, this page and the mock would send the
  // learner back and forth for ever.
  if (attempt && !attempt.result) return { isFinished: false, mockUrl: `/exams/${exam.slug}/mocks/${attempt.id}` };
  const { finished, today, examDate, started } = mockHistory(account, exam);
  const shown = finished.find((mock) => mock.attempt === (attempt?.id ?? id));
  if (!shown) return findSample(account, exam, id);
  const latest = finished.at(-1)!;
  const mocks = finished.filter(({ n }) => n <= shown.n);
  return {
    isFinished: true,
    n: shown.n,
    load: async () =>
      factsOf(exam, shown.attempt, mocks, {
        today,
        examDate,
        mocksLeft: Math.max(0, QUESTION_BANK.mocks - started),
        newerUrl: latest === shown ? null : `/exams/${exam.slug}/mocks/${latest.attempt}/result`,
      }),
  };
}
