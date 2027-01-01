"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { inputsFromForm, validate, type PlanErrors, type PlanInputs } from "@/components/plan/logic";
import { getOpenExam } from "@/data/exams/pages";
import { makeAccountPlan } from "@/mocks/accountPlan";
import { examCookie, requireAccount } from "@/mocks/learner";
import { trustedToday } from "@/mocks/plan";

export type StartState = { exam: string | null; isExamMissing: boolean; values: PlanInputs | null; errors: PlanErrors | null };

/** The first set-up without JavaScript. With it, the browser posts to /api/start instead. */
export async function startAction(_previous: StartState, form: FormData): Promise<StartState> {
  const account = await requireAccount();
  const exam = getOpenExam(String(form.get("exam") ?? ""));
  const values = inputsFromForm((name) => {
    const value = form.get(name);
    return typeof value === "string" ? value : null;
  });
  if (!exam) return { exam: null, isExamMissing: true, values, errors: validate(values, trustedToday(values.timeZone)) };
  const errors = makeAccountPlan(account, exam, values, null);
  if (errors) return { exam: exam.slug, isExamMissing: false, values, errors };
  (await cookies()).set(examCookie(exam.slug));
  redirect("/home");
}
