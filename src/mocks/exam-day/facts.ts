// What the exam-day page (screen 29) knows about a learner, saving how it went, and moving the date. Server only.
import "server-only";
import { newOutcome, type ExamDayFacts } from "@/components/exam-day/logic";
import type { ExamAnswer, Outcome } from "@/components/exam-day/types";
import { emptyMinutes, validateDate, type DateErrorCode, type PlanInputs } from "@/components/plan/logic";
import { checkQuestions } from "@/data/checks";
import type { ExamPageData } from "@/data/exams/types";
import { addDays } from "@/lib/planBuilder";
import { changePlan } from "@/mocks/account/plan";
import type { Account } from "@/mocks/auth";
import { boughtAccess } from "@/mocks/checkout/orders";
import { sampleMocks } from "@/mocks/home";
import { SAMPLE } from "@/mocks/mock-exam/bank";
import { isSampleLearner, mockHistory, SAMPLE_LEARNER } from "@/mocks/mock-exam/history";
import { hasSample } from "@/mocks/mock-exam/store";
import { myPlanFacts } from "@/mocks/my-plan/facts";
import { accountCheck, newPlan, type PlanRecord } from "@/mocks/planStore";
import { examOutcome, keepOutcome } from "./answers";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;
type Day = { today: string; mocks: ExamDayFacts["mocks"]; record: PlanRecord | null };

// ---- One sample for each state: /exams/b2c-commerce-developer/exam-day?sample=<name>, on a development server only ----

const { examDate: EXAM_DATE, today: PLANNED_ON, timeZone } = SAMPLE_LEARNER;
const AFTER = addDays(EXAM_DATE, 1);
type Sample = { today: string; mocks: number; answer?: ExamAnswer; plan?: "no-date" | "none"; fails?: boolean };

const SAMPLES: Record<string, Sample> = {
  before: { today: "2027-01-17", mocks: 3 },
  "not-ready": { today: "2027-01-16", mocks: 2 },
  today: { today: EXAM_DATE, mocks: 3 },
  after: { today: AFTER, mocks: 3 },
  passed: { today: AFTER, mocks: 3, answer: "passed" },
  "not-this-time": { today: AFTER, mocks: 3, answer: "not-this-time" },
  "not-yet": { today: AFTER, mocks: 3, answer: "not-yet" },
  "no-date": { today: PLANNED_ON, mocks: 1, plan: "no-date" },
  "no-plan": { today: PLANNED_ON, mocks: 0, plan: "none" },
  fails: { today: AFTER, mocks: 3, fails: true },
};
export const EXAM_DAY_SAMPLES = Object.keys(SAMPLES);

/** Study time from docs/screens/SIGNED-IN.md. */
export const SAMPLE_INPUTS: PlanInputs = {
  examDate: EXAM_DATE,
  noDate: false,
  minutes: { ...emptyMinutes(), mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 },
  timeZone,
};
/** The free check, 6 of 10 as in /dev/sign-in, so both build the same plan. */
const RIGHT = [true, true, true, true, false, false, true, false, false, true];
export const sampleCheck = (exam: ExamPageData) =>
  accountCheck(
    exam,
    Object.fromEntries(checkQuestions(exam.slug).slice(0, RIGHT.length).map(({ id }, i) => [id, { correct: RIGHT[i], dontKnow: false, at: "2026-12-21T09:00:00.000Z" }])),
  );

const holder = globalThis as typeof globalThis & { __rlExamDay?: { moved: Map<string, PlanRecord>; failed: Set<string> } };
/** Plans that were moved in a sample, and the learners whose first save already failed. */
const samples = (holder.__rlExamDay ??= { moved: new Map(), failed: new Set() });
const sampleKey = (account: Learner, sample: string) => `${account.id}|${sample}`;

function sampleRecord(account: Learner, exam: ExamPageData, name: string) {
  const { plan } = SAMPLES[name];
  const moved = samples.moved.get(sampleKey(account, name));
  if (moved || plan === "none") return moved ?? null;
  const inputs = plan === "no-date" ? { ...SAMPLE_INPUTS, examDate: null, noDate: true } : SAMPLE_INPUTS;
  return newPlan(exam, account.id, inputs, sampleCheck(exam), PLANNED_ON);
}

/**
 * The sample to show, or null for the learner's own data. The sample learner always sees one; coming from home with an
 * answer, the day after.
 */
export function examDaySample(account: Learner, exam: string, asked: unknown, hasAnswer = false) {
  if (!hasSample() || exam !== SAMPLE.exam) return null;
  if (typeof asked === "string" && Object.hasOwn(SAMPLES, asked)) return asked;
  if (!isSampleLearner(account, exam)) return null;
  return hasAnswer ? "after" : "before";
}

// ---- What the page shows ----

function dayOf(account: Learner, exam: ExamPageData, sample: string | null): Day {
  if (sample) return { today: SAMPLES[sample].today, mocks: sampleMocks(exam).slice(0, SAMPLES[sample].mocks), record: sampleRecord(account, exam, sample) };
  const { today, finished } = mockHistory(account, exam);
  return { today, mocks: finished, record: Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug] : null };
}

/** `sample` comes from examDaySample(). */
export function examDayFacts(account: Learner, exam: ExamPageData, sample: string | null): ExamDayFacts {
  const { today, mocks, record } = dayOf(account, exam, sample);
  const access = boughtAccess(account, exam.slug);
  // The same days as on My plan, with its missed work, mocks and reviews.
  const days = sample ? undefined : myPlanFacts(account, exam, null).plan?.tracked.days;
  const saved = record && examOutcome(account.id, exam.slug, record.plan.examDate, sample);
  const answer = sample && record && !samples.moved.has(sampleKey(account, sample)) ? SAMPLES[sample].answer : undefined;
  return {
    exam,
    today,
    timeZone: record?.inputs.timeZone ?? "UTC",
    plan: record && { ...record.plan, ...(days && { days }) },
    check: record?.check?.result ?? null,
    mocks,
    outcome: saved ?? (answer ? newOutcome(answer) : null),
    accessUntil: access?.until ?? null,
    sample,
  };
}

// ---- Saving ----

/** "date": there is no such exam behind this learner any more, or it hasn't been yet. "failed": only in the sample that fails once. */
export function saveOutcome(account: Learner, exam: ExamPageData, sample: string | null, examDate: string, outcome: Outcome): "saved" | "date" | "failed" {
  const { today, record } = dayOf(account, exam, sample);
  if (!record || record.plan.isTarget || record.plan.examDate !== examDate || today <= examDate) return "date";
  if (sample && SAMPLES[sample].fails && !samples.failed.has(account.id)) {
    samples.failed.add(account.id);
    return "failed";
  }
  keepOutcome(account.id, exam.slug, examDate, sample, outcome);
  return "saved";
}

/** A new exam date, or null for "No date yet". The plan is built again from today, with the same study time. */
export function moveExamDate(account: Learner, exam: ExamPageData, sample: string | null, examDate: string | null): "saved" | "no-plan" | DateErrorCode {
  const { today, record } = dayOf(account, exam, sample);
  if (!record) return "no-plan";
  const error = validateDate(examDate, examDate === null, today);
  if (error) return error;
  if (sample) samples.moved.set(sampleKey(account, sample), newPlan(exam, account.id, { ...record.inputs, examDate, noDate: examDate === null }, record.check, today));
  // The same change as on My plan (22), so what was read and practised still counts.
  else changePlan(account, exam, null, { examDate }, false);
  return "saved";
}
