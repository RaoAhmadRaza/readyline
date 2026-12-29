// The finished mock behind the result page (screen 26), and the samples that open each of its states. Server only.
import "server-only";
import type { ResultFacts } from "@/components/mock-result/logic";
import { todayIn } from "@/components/plan/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import type { ExamPageData } from "@/data/exams/types";
import { addDays } from "@/lib/planBuilder";
import type { MockResult } from "@/lib/strength";
import type { Account } from "@/mocks/auth";
import { sampleMocks } from "@/mocks/home";
import { SAMPLE } from "./bank";
import { getAttempt, hasSample, type MockAttempt } from "./store";

type Learner = Pick<Account, "id" | "plans">;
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

/** ponytail: only the sample mock 2 can be taken yet, so the mock before it is the sample learner's. Read the account's own once they are stored. */
function mocksUpTo({ number, result }: Required<Pick<MockAttempt, "number" | "result">>, exam: ExamPageData, date: string): MockResult[] {
  const [one] = sampleMocks(exam);
  return [{ ...one, date: addDays(date, -6) }, { n: number, date, right: result.right, repeated: 0, sections: result.sections }];
}

/** Null for an attempt that doesn't exist, belongs to someone else or is for another exam: they all look the same. */
export function findResult(account: Learner, exam: ExamPageData, id: string): FoundResult | null {
  const sample = findSample(account, exam, id);
  if (sample) return sample;
  const attempt = getAttempt(id, account.id);
  if (!attempt || attempt.exam !== exam.slug) return null;
  // Only `result` says that it is finished, as in statusOf(): if the two disagreed, this page and the mock would send the
  // learner back and forth for ever.
  const { result, finishedAt = attempt.endsAt, number } = attempt;
  if (!result) return { isFinished: false, mockUrl: `/exams/${exam.slug}/mocks/${attempt.id}` };
  const inputs = Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug].inputs : null;
  const timeZone = inputs?.timeZone ?? "UTC";
  const mocks = mocksUpTo({ number, result }, exam, todayIn(timeZone, finishedAt));
  return {
    isFinished: true,
    n: number,
    load: async () => factsOf(exam, attempt.id, mocks, { today: todayIn(timeZone), examDate: inputs && !inputs.noDate ? inputs.examDate : null }),
  };
}
