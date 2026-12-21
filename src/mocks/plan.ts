// Mock plan builder for screen 7 until Supabase exists. Screen 8 builds the real plan from these inputs.
import { daysBetween, hasErrors, isIsoDate, todayIn, validate, type PlanErrors, type PlanInputs } from "@/components/plan/logic";

export type BuildResult = { ok: true; planId: string; planUrl: string } | { ok: false; errors: PlanErrors };

/** Kept short so the spinner shows; the brief allows up to 1 s. */
export const MOCK_DELAY_MS = 300;

/**
 * Validates on the server with the same rules as the browser. The browser's `today` is trusted only within a day of
 * the server's own date in that time zone (a learner sitting on midnight); anything else uses the server's.
 */
export function buildPlan(exam: string, inputs: PlanInputs, clientToday?: unknown): BuildResult {
  const serverToday = todayIn(inputs.timeZone);
  const today = isIsoDate(clientToday) && Math.abs(daysBetween(serverToday, clientToday)) <= 1 ? clientToday : serverToday;
  const errors = validate(inputs, today);
  if (hasErrors(errors)) return { ok: false, errors };
  const planId = crypto.randomUUID();
  return { ok: true, planId, planUrl: `/exams/${exam}/plan/preview?plan=${planId}` };
}
