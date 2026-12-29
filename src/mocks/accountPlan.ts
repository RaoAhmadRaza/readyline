// First set-up (screen 17): a plan that goes straight into the account.
import "server-only";
import { hasErrors, validate, type PlanErrors, type PlanInputs } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import { saveAccountPlan, type Account } from "./auth";
import { trustedToday } from "./plan";
import { accountCheck, checkSummary, newPlan } from "./planStore";

/** Validates like plan setup, then saves the plan to this account. The account's own check counts before the device's copy. */
export function makeAccountPlan(account: Account, exam: ExamPageData, inputs: PlanInputs, sentCheck: unknown, clientToday?: unknown): PlanErrors | null {
  const today = trustedToday(inputs.timeZone, clientToday);
  const errors = validate(inputs, today);
  if (hasErrors(errors)) return errors;
  const check = accountCheck(exam, account.checks[exam.slug]) ?? checkSummary(exam, sentCheck);
  saveAccountPlan(account.id, newPlan(exam, account.id, inputs, check, today));
  return null;
}
