// How each learner's exam went, by their own account. In memory until Supabase. Server only.
// Home reads it too, so this file imports nothing from home or the mocks.
import "server-only";
import type { Outcome } from "@/components/exam-day/types";

const holder = globalThis as typeof globalThis & { __rlExamAnswers?: Map<string, Outcome> };
const answers = (holder.__rlExamAnswers ??= new Map());

/** One answer for each exam date: a learner who sits the exam again is asked again. */
const keyOf = (accountId: string, exam: string, examDate: string, sample: string | null) => [accountId, exam, examDate, sample ?? ""].join("|");

export const examOutcome = (accountId: string, exam: string, examDate: string, sample: string | null = null) =>
  answers.get(keyOf(accountId, exam, examDate, sample)) ?? null;

/** The account was deleted. */
export function forgetOutcomes(accountId: string) {
  for (const key of answers.keys()) if (key.startsWith(`${accountId}|`)) answers.delete(key);
}

export function keepOutcome(accountId: string, exam: string, examDate: string, sample: string | null, outcome: Outcome) {
  answers.set(keyOf(accountId, exam, examDate, sample), outcome);
}
