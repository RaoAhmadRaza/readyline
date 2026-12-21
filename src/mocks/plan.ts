// Mock plan backend until Supabase exists: validates the setup answers, then builds and stores the plan (screen 8).
import { daysBetween, hasErrors, isIsoDate, todayIn, validate, type PlanErrors, type PlanInputs } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { createPlan, type CheckSummary } from "./planStore";

export type BuildResult = { ok: true; planId: string; planUrl: string } | { ok: false; errors: PlanErrors };

/** Kept short so the spinner shows; the brief allows up to 1 s. */
export const MOCK_DELAY_MS = 300;

/**
 * The browser's `today` is trusted only within a day of the server's own date in that time zone (a learner sitting
 * on midnight); anything else uses the server's.
 */
export function trustedToday(timeZone: string, clientToday?: unknown) {
  const serverToday = todayIn(timeZone);
  return isIsoDate(clientToday) && Math.abs(daysBetween(serverToday, clientToday)) <= 1 ? clientToday : serverToday;
}

/** Validates on the server with the same rules as the browser, then builds and stores the plan for this guest. */
export function buildPlan(
  exam: ExamPageData,
  inputs: PlanInputs,
  owner: { guestId: string; check: CheckSummary | null },
  clientToday?: unknown,
): BuildResult {
  const today = trustedToday(inputs.timeZone, clientToday);
  const errors = validate(inputs, today);
  if (hasErrors(errors)) return { ok: false, errors };
  const { plan } = createPlan(exam, owner.guestId, inputs, owner.check, today);
  return { ok: true, planId: plan.id, planUrl: `/exams/${exam.slug}/plan/preview?plan=${plan.id}` };
}
