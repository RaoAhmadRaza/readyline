// The learner's saved plan, and changing its date, study days or time zone. Account (23) uses it, My plan (22) will too. Server only.
import "server-only";
import { hasErrors, isValidTimeZone, validate, type MinutesByDay, type PlanErrors, type PlanInputs } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { planChanges, type PlanChange } from "@/lib/planChanges";
import { saveAccountPlan, type Account } from "@/mocks/auth";
import { SAMPLE_INPUTS, sampleCheck } from "@/mocks/exam-day/facts";
import { isSampleLearner, mockHistory, SAMPLE_LEARNER } from "@/mocks/mock-exam/history";
import { newPlan, type PlanRecord } from "@/mocks/planStore";

type Learner = Pick<Account, "id" | "email" | "plans">;
/** What a sample shows instead of the sample learner's own day. */
export type PlanSample = { name: string; today: string; mocksStarted: number; plan?: "no-date" | "none" };
export type SavedPlan = { today: string; mocksStarted: number; record: PlanRecord | null };

const holder = globalThis as typeof globalThis & { __rlSamplePlans?: Map<string, PlanRecord> };
/** Plans changed by the sample learner. Their other screens keep the numbers of docs/screens/SIGNED-IN.md. */
const changed = (holder.__rlSamplePlans ??= new Map());
const keyOf = (account: Learner, sample: PlanSample | null) => `${account.id}|${sample?.name ?? ""}`;

function samplePlan(account: Learner, exam: ExamPageData, sample: PlanSample | null, mocksStarted: number) {
  const kept = changed.get(keyOf(account, sample));
  if (kept || sample?.plan === "none") return kept ?? null;
  const inputs = sample?.plan === "no-date" ? { ...SAMPLE_INPUTS, examDate: null, noDate: true } : SAMPLE_INPUTS;
  // Built on the sample's own day, so that a later one still has the plan it had.
  return newPlan(exam, account.id, inputs, sampleCheck(exam), SAMPLE_LEARNER.today, { mocksTaken: Math.min(mocksStarted, 1) });
}

export function savedPlan(account: Learner, exam: ExamPageData, sample: PlanSample | null): SavedPlan {
  if (sample) return { today: sample.today, mocksStarted: sample.mocksStarted, record: samplePlan(account, exam, sample, sample.mocksStarted) };
  const { today, started } = mockHistory(account, exam);
  if (isSampleLearner(account, exam.slug)) return { today, mocksStarted: started, record: samplePlan(account, exam, null, started) };
  return { today, mocksStarted: started, record: Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug] : null };
}

function keep(account: Learner, exam: ExamPageData, sample: PlanSample | null, record: PlanRecord) {
  if (sample || isSampleLearner(account, exam.slug)) changed.set(keyOf(account, sample), record);
  else saveAccountPlan(account.id, record);
}

export type NewDays = { examDate: string | null } | { minutes: MinutesByDay };
export type Changed = { changes: PlanChange[] } | { errors: PlanErrors } | { refused: "no-plan" };

/** Builds the plan again from today and says what moves. `isPreview`: without saving it. */
export function changePlan(account: Learner, exam: ExamPageData, sample: PlanSample | null, days: NewDays, isPreview: boolean): Changed {
  const { today, mocksStarted, record } = savedPlan(account, exam, sample);
  if (!record) return { refused: "no-plan" };
  const inputs: PlanInputs = "minutes" in days ? { ...record.inputs, minutes: days.minutes } : { ...record.inputs, examDate: days.examDate, noDate: days.examDate === null };
  const errors = validate(inputs, today);
  if (hasErrors(errors)) return { errors };
  const mode = "minutes" in days ? record.plan.mode : undefined;
  const next = newPlan(exam, account.id, inputs, record.check, today, { mode, mocksTaken: mocksStarted });
  // A plan from before the first mock counts them all.
  const before = { ...record.plan, mocks: record.plan.mocks.filter(({ n }) => n > mocksStarted) };
  if (!isPreview) keep(account, exam, sample, next);
  return { changes: planChanges(before, next.plan) };
}

/** The dates stay: a time zone only decides when a day begins. */
export function changeTimeZone(account: Learner, exam: ExamPageData, sample: PlanSample | null, timeZone: string): "saved" | "no-plan" | "unknown" {
  const { record } = savedPlan(account, exam, sample);
  if (!record) return "no-plan";
  if (!isValidTimeZone(timeZone)) return "unknown";
  keep(account, exam, sample, { ...record, inputs: { ...record.inputs, timeZone } });
  return "saved";
}

export function forgetChangedPlans(accountId: string) {
  for (const key of changed.keys()) if (key.startsWith(`${accountId}|`)) changed.delete(key);
}
