// One learner's mocks for one exam: the list (24) and the result (26) read the same ones. Server only.
import "server-only";
import { todayIn, daysBetween } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { addDays, type Plan } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { mocksAhead } from "@/lib/planMocks";
import { trackPlan } from "@/lib/planProgress";
import type { MockResult } from "@/lib/strength";
import type { Account } from "@/mocks/auth";
import { SAMPLE_EMAIL, sampleMocks } from "@/mocks/sampleMocks";
import { SAMPLE } from "./bank";
import { attemptsOf, hasSample, type MockAttempt } from "./store";

export type Learner = Pick<Account, "id" | "email" | "plans">;
export type FinishedMock = MockResult & { attempt: string };

export type MockHistory = {
  /** ISO dates in the learner's time zone. */
  today: string;
  examDate: string | null;
  /** One day for each mock that is left and has one, as on My plan. */
  plannedDates: string[];
  /** Oldest first. */
  finished: FinishedMock[];
  /** Started and not finished, in any exam: only one mock runs at a time. */
  open: MockAttempt | null;
  /** Mocks begun for this exam, finished or not. */
  started: number;
};

/**
 * The sample learner of docs/screens/SIGNED-IN.md, for whom it is always Thursday 14 January 2027: real times move by the
 * same number of days. Written here because the plan that /dev/sign-in builds changes with the real date.
 */
export const SAMPLE_LEARNER = {
  timeZone: "Asia/Karachi",
  today: "2027-01-14",
  examDate: "2027-01-24",
  plannedDates: ["2027-01-10", "2027-01-16", "2027-01-17"],
  paidOn: "2027-01-04",
  /** Screen 26's sample of mock 1. */
  firstAttempt: "sample-1",
};

/** Also any address that starts with "paid-", so each browser test can have a paid learner of its own. */
export const isSampleLearner = ({ email }: Pick<Learner, "email">, exam: string) =>
  hasSample() && exam === SAMPLE.exam && (email === SAMPLE_EMAIL || email.startsWith("paid-"));

type Calendar = Pick<MockHistory, "examDate"> & { /** The sample learner's days are fixed. */ plannedDates?: string[]; plan: Plan | null; dayOf: (time?: number) => string };

function calendarOf(account: Learner, exam: string): Calendar {
  if (isSampleLearner(account, exam)) {
    const { timeZone, today, examDate, plannedDates } = SAMPLE_LEARNER;
    const shift = daysBetween(todayIn(timeZone), today);
    return { examDate, plannedDates, plan: null, dayOf: (time) => addDays(todayIn(timeZone, time), shift) };
  }
  const record = Object.hasOwn(account.plans, exam) ? account.plans[exam] : null;
  const timeZone = record?.inputs?.timeZone ?? "UTC";
  return {
    examDate: record?.inputs && !record.inputs.noDate ? record.inputs.examDate : null,
    plan: record?.plan ?? null,
    dayOf: (time) => todayIn(timeZone, time),
  };
}

/** The learner's date for one exam, now or at another time. */
export const dayFor = (account: Learner, exam: string, time?: number) => calendarOf(account, exam).dayOf(time);

// ponytail: every sample mock is made of the same 60 questions, so "repeated" would be true after the first. Count them
// once each mock has its own.
const toFinished = ({ id, number, result, finishedAt, endsAt }: MockAttempt, dayOf: Calendar["dayOf"]): FinishedMock[] =>
  result ? [{ attempt: id, n: number, date: dayOf(finishedAt ?? endsAt), right: result.right, repeated: 0, sections: result.sections }] : [];

/** Mock 1 of the sample learner. The development sample is a mock 2, so whoever has one also took mock 1. */
function sampleFirst(account: Learner, exam: ExamPageData, own: MockAttempt[], dayOf: Calendar["dayOf"]): FinishedMock[] {
  if (!hasSample() || exam.slug !== SAMPLE.exam || own.some(({ number }) => number === 1)) return [];
  const [first] = sampleMocks(exam);
  const attempt = SAMPLE_LEARNER.firstAttempt;
  if (isSampleLearner(account, exam.slug)) return [{ ...first, attempt }];
  const second = own.find(({ number }) => number === SAMPLE.number);
  return second ? [{ ...first, attempt, date: addDays(dayOf(second.finishedAt ?? Math.min(Date.now(), second.endsAt)), -6) }] : [];
}

export function mockHistory(account: Learner, exam: ExamPageData): MockHistory {
  const { dayOf, examDate, plannedDates, plan } = calendarOf(account, exam.slug);
  const attempts = attemptsOf(account.id);
  const own = attempts.filter((attempt) => attempt.exam === exam.slug);
  const first = sampleFirst(account, exam, own, dayOf);
  const today = dayOf();
  const finished = [...first, ...own.flatMap((attempt) => toFinished(attempt, dayOf))].toSorted((a, b) => a.n - b.n);
  const started = first.length + own.length;
  // Ticks don't move a mock, so they are left out.
  const followed = plan && trackPlan({ plan, progress: { past: [], done: {} }, mocks: finished, started, today, isFree: false, config: PLAN_CONFIG });
  return {
    today,
    examDate,
    plannedDates: plannedDates ?? (followed ? mocksAhead(followed.days, started).map(({ date }) => date) : []),
    finished,
    open: attempts.find(({ result }) => !result) ?? null,
    started,
  };
}
