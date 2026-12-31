// Tells My plan (22) that a set from the plan is finished, so the task ticks itself. Server only.
import "server-only";
import { getExamPage } from "@/data/exams/pages";
import type { Account } from "@/mocks/auth";
import { savedPlan } from "@/mocks/account/plan";
import { myPlanFacts } from "@/mocks/my-plan/facts";
import { tickTask } from "@/mocks/my-plan/progress";
import { tickReviews } from "@/mocks/reviews/page";
import { isAllChecked, type PracticeSet } from "./store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

/**
 * A finished set of one section ticks today's practice task of that section, when it has at least as many questions.
 * Today's tasks include the ones moved from missed days. One set ticks one task, once.
 */
function tickPractice(account: Learner, set: PracticeSet) {
  const exam = getExamPage(set.exam);
  // A mixed set, and a sample review set, are no section's practice.
  if (!exam || set.isPlanSeen || set.isMixed || set.reviewDays || !(set.isFinished || isAllChecked(set))) return;
  set.isPlanSeen = true;
  const { today, plan } = myPlanFacts(account, exam, null);
  const task = plan?.tracked.days
    .find(({ date }) => date === today)
    ?.tasks.find(({ type, section, questions = 0, doneOn }) => type === "drill" && !doneOn && section === set.name && questions <= set.items.length);
  const { record, progress } = savedPlan(account, exam, null);
  if (task && record) tickTask({ account, exam: exam.slug, sample: null }, record.plan, progress, task.id, today);
}

/** Call after a checked answer and after finishing: it does nothing until there is something to tick. */
export function tickPlan(account: Learner, set: PracticeSet) {
  if (set.isCounted) tickReviews(account, set);
  else tickPractice(account, set);
}
