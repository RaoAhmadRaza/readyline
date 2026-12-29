// Where a login ends. Pure, so tests cover every kind of learner.
import { withParam } from "./nextPath";

type Login = {
  /** An exam whose saved plan the learner must replace or keep. */
  pendingExam: string | null;
  /** Where they were going, already checked by nextPath(). */
  next: string | null;
  hasPlan: boolean;
  moved: "check-and-plan" | "check" | null;
  /** The exam of the check that moved: set-up preselects it. */
  checkExam: string | null;
};

/** `migrated` tells the page what moved: it clears this device's copies, then says so (WelcomeToast). */
export const MIGRATED = "migrated";

export function afterLogin({ pendingExam, next, hasPlan, moved, checkExam }: Login): string {
  if (pendingExam) return `/auth/replace-plan?exam=${encodeURIComponent(pendingExam)}`;
  const mark = (path: string) => (moved ? withParam(path, MIGRATED, moved === "check" ? "check" : "1") : path);
  if (next) return mark(next);
  if (hasPlan) return mark("/home#plan");
  return mark(checkExam ? `/start?exam=${checkExam}` : "/start");
}
