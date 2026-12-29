import type { deriveProgress } from "@/lib/progress";

export type Saved = { title: string; line: string };

/**
 * Pure. The guest's most recent work on this device, in words. Self-contained like deriveProgress, which it is given:
 * the login page inlines both into its pre-paint script. A finished check shows its score, an unfinished one how far it got.
 */
export function savedWork(
  exams: string[],
  read: (key: string) => string | null,
  now: number,
  ttlDays: number,
  derive: typeof deriveProgress,
): Saved | null {
  const DAY = 86400000;
  let best: (Saved & { at: number }) | null = null;
  const offer = (at: number, title: string, line: string) => {
    if (!best || at > best.at) best = { at, title, line };
  };
  for (const exam of exams) {
    let plan: { planId?: unknown; createdAt?: unknown } | null = null;
    try {
      plan = JSON.parse(read(`rl:plan:${exam}`) ?? "null");
    } catch {
      // damaged: no plan
    }
    const made = plan && typeof plan.planId === "string" ? Date.parse(String(plan.createdAt)) : NaN;
    if (now - made <= ttlDays * DAY) {
      offer(made, "Your check and plan are safe.", "They move into your account.");
      continue;
    }
    const { progress } = derive(exam, read(`rl:check:${exam}`), null, now, ttlDays);
    const line = "It moves into your account.";
    if (progress.kind === "check_finished") {
      offer(Date.parse(progress.lastAnswerAt), `Your check is safe: ${progress.score} of ${progress.total}.`, line);
    } else if (progress.kind === "check_in_progress" && progress.answered > 0) {
      offer(Date.parse(progress.lastAnswerAt), `Your check is safe: ${progress.answered} of 10 answered.`, line);
    }
  }
  if (!best) return null;
  const { title, line } = best as Saved;
  return { title, line };
}
