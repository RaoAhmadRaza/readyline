import type { HomeExam } from "@/components/home-screen/logic";
import type { MinutesByDay } from "@/components/plan/logic";
import type { Plan } from "@/lib/planBuilder";
import type { TrackedPlan } from "@/lib/planProgress";

/** What the server knows. */
export type MyPlanFacts = {
  exam: HomeExam;
  /** ISO date in the learner's time zone. */
  today: string;
  timeZone: string;
  sample: string | null;
  isFree: boolean;
  /** They told us how this exam went (29). */
  hasExamAnswer: boolean;
  plan: {
    version: string;
    examDate: string;
    /** No exam date: the plan works towards its own. */
    isTarget: boolean;
    minutes: MinutesByDay;
    weeklyMinutes: number;
    mocksLeft: number;
    tracked: TrackedPlan;
    timeShort: NonNullable<Plan["timeShort"]> | null;
  } | null;
};
