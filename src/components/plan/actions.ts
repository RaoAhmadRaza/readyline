"use server";

import { redirect } from "next/navigation";
import { getExamPage } from "@/data/exams/pages";
import { buildPlan } from "@/mocks/plan";
import { inputsFromForm, type PlanErrors, type PlanInputs } from "./logic";

export type PlanActionState = { values: PlanInputs | null; errors: PlanErrors | null };

/**
 * The form without JavaScript. With JavaScript the browser validates and posts to /api/plan instead, so this runs
 * only for a real form post: it validates on the server, then re-renders with the errors or goes to the plan.
 */
export async function planAction(_previous: PlanActionState, form: FormData): Promise<PlanActionState> {
  const exam = getExamPage(String(form.get("exam") ?? ""));
  if (!exam) redirect("/exams");
  const values = inputsFromForm((name) => {
    const value = form.get(name);
    return typeof value === "string" ? value : null;
  });
  const result = buildPlan(exam.slug, values);
  if (result.ok) redirect(result.planUrl);
  return { values, errors: result.errors };
}
