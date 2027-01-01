// What My plan (screen 22) knows about a learner, and ticking reading by hand. Server only.
import "server-only";
import type { MyPlanFacts } from "@/components/my-plan/types";
import type { Weekday } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { timeShortFor, trackPlan } from "@/lib/planProgress";
import { isFreeSample, planSample } from "@/mocks/account/facts";
import { savedPlan } from "@/mocks/account/plan";
import type { Account } from "@/mocks/auth";
import { lastAccess } from "@/mocks/checkout/orders";
import { examOutcome } from "@/mocks/exam-day/answers";
import { planReviews } from "@/mocks/reviews/store";
import { findTask, tickTask, versionOf } from "./progress";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

/** `sample` comes from accountSample(): both pages show the same samples. */
export function myPlanFacts(account: Learner, exam: ExamPageData, sample: string | null): MyPlanFacts {
  const { today, mocksStarted, mocks, record, progress } = savedPlan(account, exam, planSample(sample));
  const until = isFreeSample(sample) ? null : (lastAccess(account, exam.slug)?.until ?? null);
  const isFree = until === null || until < today;
  const base = { exam: { slug: exam.slug, shortName: exam.shortName, sections: exam.sections, readyScore: exam.readyScore }, today, sample, isFree };
  if (!record) return { ...base, timeZone: "UTC", hasExamAnswer: false, plan: null };

  const { plan, inputs } = record;
  const reviews = sample ? undefined : planReviews(account, exam);
  const tracked = trackPlan({ plan, progress, mocks, started: mocksStarted, reviews, today, isFree, config: PLAN_CONFIG });
  const minutes = Object.fromEntries(Object.entries(inputs.minutes).map(([day, value]) => [day, value ?? 0])) as Record<Weekday, number>;
  return {
    ...base,
    timeZone: inputs.timeZone,
    hasExamAnswer: examOutcome(account.id, exam.slug, plan.examDate) !== null,
    plan: {
      version: versionOf(plan),
      examDate: plan.examDate,
      isTarget: plan.isTarget,
      minutes: inputs.minutes,
      weeklyMinutes: plan.weeklyMinutes,
      mocksLeft: Math.max(0, PLAN_CONFIG.mocks - mocksStarted),
      tracked,
      timeShort: plan.timeShort ?? (tracked.leftMinutes > 0 ? timeShortFor(tracked.leftMinutes, today, plan.examDate, minutes) : null),
    },
  };
}

/** Only reading is ticked by hand. "unknown": there is no such task in this version of the plan any more. */
export function tickReading(account: Learner, exam: ExamPageData, sample: string | null, version: string, id: string, isDone: boolean): "saved" | "unknown" {
  const { today, record, progress } = savedPlan(account, exam, planSample(sample));
  if (!record || versionOf(record.plan) !== version || findTask(record.plan, id)?.type !== "read") return "unknown";
  tickTask({ account, exam: exam.slug, sample }, record.plan, progress, id, isDone ? today : null);
  return "saved";
}
