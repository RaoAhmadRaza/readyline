// The learner's saved plan and its ticks, and changing its date, study days or time zone. Account (23) and My plan (22) use it. Server only.
import "server-only";
import { hasErrors, isValidTimeZone, validate, type MinutesByDay, type PlanErrors, type PlanInputs } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { addDays, weekdayOf, type Plan, type PlanMode } from "@/lib/planBuilder";
import { planChanges, type PlanChange } from "@/lib/planChanges";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { mocksAhead } from "@/lib/planMocks";
import { readyToRebuild, taskId, trackPlan, type MockDone, type PlanProgress } from "@/lib/planProgress";
import { saveAccountPlan, type Account } from "@/mocks/auth";
import { SAMPLE_INPUTS, sampleCheck } from "@/mocks/exam-day/facts";
import { sampleMocks, sampleTasks } from "@/mocks/home";
import { isSampleLearner, mockHistory, SAMPLE_LEARNER } from "@/mocks/mock-exam/history";
import { keepProgress, progressOf } from "@/mocks/my-plan/progress";
import { newPlan, type PlanRecord } from "@/mocks/planStore";
import { planReviews } from "@/mocks/reviews/store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;
/** What a sample shows instead of the sample learner's own day. */
export type PlanSample = {
  name: string;
  today: string;
  mocksStarted: number;
  /** first: the plan of the first day, still followed. tight: nothing was studied before it was built. */
  plan?: "no-date" | "none" | "first" | "tight";
  /** Days on which nothing was ticked. */
  missed?: string[];
};
export type SavedPlan = { today: string; mocksStarted: number; mocks: MockDone[]; record: PlanRecord | null; progress: PlanProgress };

const holder = globalThis as typeof globalThis & { __rlSamplePlans?: Map<string, PlanRecord> };
/** Plans changed by the sample learner. Their other screens keep the numbers of docs/screens/SIGNED-IN.md. */
const changed = (holder.__rlSamplePlans ??= new Map());
const keyOf = (account: Learner, sample: PlanSample | null) => `${account.id}|${sample?.name ?? ""}`;

const FIRST_DAY = "2026-12-21";
/** The one day that the sample learner missed, and the day it was made up for. */
const MISSED = "2027-01-07";
const MADE_UP = "2027-01-09";
const NOTHING: PlanProgress = { past: [], done: {} };

/** Every task ticked on its own day, but for the missed ones. */
const tickedBefore = (plan: Plan, today: string, missed: readonly string[]) =>
  Object.fromEntries(plan.days.filter(({ date }) => date < today && !missed.includes(date)).flatMap(({ date, tasks }) => tasks.map((_, i) => [taskId(date, i), date])));

function samplePlan(account: Learner, exam: ExamPageData, sample: PlanSample | null, today: string, mocksStarted: number): Pick<SavedPlan, "record" | "progress"> {
  if (sample?.plan === "none") return { record: changed.get(keyOf(account, sample)) ?? null, progress: NOTHING };
  const build = (inputs: PlanInputs, builtOn: string, options?: Parameters<typeof newPlan>[5]) => {
    const record = newPlan(exam, account.id, inputs, sampleCheck(exam), builtOn, options);
    return { ...record, plan: { ...record.plan, id: `sample-${sample?.name ?? "day"}` } };
  };
  const first = build(SAMPLE_INPUTS, FIRST_DAY);
  let record = first;
  let progress: PlanProgress = { past: [], done: tickedBefore(first.plan, today, sample?.missed ?? []) };
  if (sample?.plan !== "first") {
    // What the earlier days held isn't said: the questions and the topic of 14 January are still new to them.
    const past = first.plan.days.filter(({ date }) => date < SAMPLE_LEARNER.today).map((day) => ({ ...day, tasks: day.tasks.map(({ type, n, minutes }) => ({ type, n, minutes })) }));
    const minutes = past.reduce((sum, day) => sum + day.minutes, 0);
    const tasks = sampleTasks(exam);
    const read = tasks.flatMap(({ href }) => (href ? [href] : []));
    const inputs = sample?.plan === "no-date" ? { ...SAMPLE_INPUTS, examDate: null, noDate: true } : SAMPLE_INPUTS;
    // Built on the sample's own day, so that a later one still has the plan it had.
    record = build(inputs, SAMPLE_LEARNER.today, {
      mocksTaken: Math.min(mocksStarted, 1),
      done: { read, questions: {}, minutes: sample?.plan === "tight" ? 0 : minutes, today: tasks },
    });
    const earlier = { ...tickedBefore(first.plan, SAMPLE_LEARNER.today, [MISSED]), [taskId(MISSED, 0)]: MADE_UP };
    progress = { past, done: { ...earlier, ...tickedBefore(record.plan, today, []) } };
  }
  record = changed.get(keyOf(account, sample)) ?? record;
  return { record, progress: progressOf(ownerOf(account, exam, sample), record.plan, progress) };
}

const ownerOf = (account: Learner, exam: ExamPageData, sample: PlanSample | null) => ({ account, exam: exam.slug, sample: sample?.name ?? null });

export function savedPlan(account: Learner, exam: ExamPageData, sample: PlanSample | null): SavedPlan {
  if (sample) {
    const { today, mocksStarted } = sample;
    return { today, mocksStarted, mocks: sampleMocks(exam).slice(0, mocksStarted), ...samplePlan(account, exam, sample, today, mocksStarted) };
  }
  const { today, started, finished } = mockHistory(account, exam);
  const base = { today, mocksStarted: started, mocks: finished };
  if (isSampleLearner(account, exam.slug)) return { ...base, ...samplePlan(account, exam, null, today, started) };
  const record = Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug] : null;
  return { ...base, record, progress: record ? progressOf(ownerOf(account, exam, null), record.plan) : NOTHING };
}

function keep(account: Learner, exam: ExamPageData, sample: PlanSample | null, record: PlanRecord) {
  if (sample || isSampleLearner(account, exam.slug)) changed.set(keyOf(account, sample), record);
  else saveAccountPlan(account.id, record);
}

/** "focus": the best plan that fits before the date there is. */
export type NewDays = { examDate: string | null } | { minutes: MinutesByDay } | { mode: "focus" };
export type Changed = { changes: PlanChange[] } | { errors: PlanErrors } | { refused: "no-plan" };

/** Builds the plan again from today and says what moves. `isPreview`: without saving it. */
export function changePlan(account: Learner, exam: ExamPageData, sample: PlanSample | null, days: NewDays, isPreview: boolean): Changed {
  const { today, mocksStarted, mocks, record, progress } = savedPlan(account, exam, sample);
  if (!record) return { refused: "no-plan" };
  const inputs: PlanInputs =
    "minutes" in days ? { ...record.inputs, minutes: days.minutes }
    : "examDate" in days ? { ...record.inputs, examDate: days.examDate, noDate: days.examDate === null }
    : record.inputs;
  const errors = validate(inputs, today);
  if (hasErrors(errors)) return { errors };
  const mode: PlanMode | undefined = "mode" in days ? days.mode : "minutes" in days ? record.plan.mode : undefined;
  const isWorkDay = inputs.minutes[weekdayOf(today)] !== 0 && (inputs.examDate === null || today < addDays(inputs.examDate, -PLAN_CONFIG.reviewOnlyDays));
  const { done, progress: carried } = readyToRebuild(record.plan, progress, mocks, today, isWorkDay, mocksStarted);
  const waiting = sample ? undefined : planReviews(account, exam).waiting;
  const next = newPlan(exam, account.id, inputs, record.check, today, { mode, mocksTaken: mocksStarted, done, waiting });
  // The mocks that are left, on the days where My plan shows them now.
  const { days: followed } = trackPlan({ plan: record.plan, progress, mocks, started: mocksStarted, today, isFree: false, config: PLAN_CONFIG });
  const before = { ...record.plan, mocks: mocksAhead(followed, mocksStarted) };
  if (!isPreview) {
    keep(account, exam, sample, next);
    keepProgress(ownerOf(account, exam, sample), next.plan, carried);
  }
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
