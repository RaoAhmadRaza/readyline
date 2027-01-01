// Tells My plan (22) that a set from the plan is finished, so the task ticks itself. Server only.
import "server-only";
import { getExamPage } from "@/data/exams/pages";
import type { Account } from "@/mocks/auth";
import { savedPlan } from "@/mocks/account/plan";
import { myPlanFacts } from "@/mocks/my-plan/facts";
import { tickTask } from "@/mocks/my-plan/progress";
import { tickReviews } from "@/mocks/reviews/page";
import { freeLeftOf, isOver, type PracticeSet } from "./store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

/**
 * A finished set of one section ticks today's practice task of that section, when it has at least as many questions.
 * Today's tasks include the ones moved from missed days. One set ticks one task, once. A free account that has used up its
 * questions, in any section, has done the day's practice: no more can be started.
 */
function tickPractice(account: Learner, set: PracticeSet) {
  const exam = getExamPage(set.exam);
  // A sample review set is no practice.
  if (!exam || set.isPlanSeen || set.reviewDays || !isOver(set)) return;
  set.isPlanSeen = true;
  const { today, isFree, plan } = myPlanFacts(account, exam, null);
  const open = plan?.tracked.days.find(({ date }) => date === today)?.tasks.filter(({ type, doneOn }) => type === "drill" && !doneOn) ?? [];
  const isUsedUp = isFree && freeLeftOf(account.id, exam.slug) === 0;
  const own = open.filter(({ section, questions = 0 }) => !set.isMixed && section === set.name && questions <= set.items.length).slice(0, 1);
  for (const task of isUsedUp ? open : own) {
    const { record, progress } = savedPlan(account, exam, null);
    if (record) tickTask({ account, exam: exam.slug, sample: null }, record.plan, progress, task.id, today);
  }
}

/** Call after a checked answer and after finishing: it does nothing until there is something to tick. */
export function tickPlan(account: Learner, set: PracticeSet) {
  if (set.isCounted) tickReviews(account, set);
  else tickPractice(account, set);
}
