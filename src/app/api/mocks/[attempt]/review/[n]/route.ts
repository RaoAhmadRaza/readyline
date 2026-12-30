import { getExamPage } from "@/data/exams/pages";
import { currentAccount } from "@/mocks/learner";
import { SAMPLE } from "@/mocks/mock-exam/bank";
import { notFound, reply } from "@/mocks/mock-exam/http";
import { failsAsSample, findReview } from "@/mocks/mock-exam/review";
import { getAttempt } from "@/mocks/mock-exam/store";

/** GET → ReviewQuestion: one question of a finished mock, with its answer and reasons. */
export async function GET(_request: Request, ctx: RouteContext<"/api/mocks/[attempt]/review/[n]">) {
  const account = await currentAccount();
  if (!account) return reply({ error: "Log in first." }, 401);
  const { attempt, n } = await ctx.params;
  // The samples have no attempt behind them; they are all for one exam.
  const exam = getExamPage(getAttempt(attempt, account.id)?.exam ?? SAMPLE.exam)!;
  const found = findReview(account, exam, attempt);
  if (!found) return notFound();
  if (!found.isFinished) return reply({ error: "This mock isn't finished." }, 409);
  const review = await found.load().catch(() => null);
  if (!review) return reply({ error: "Try again." }, 503);
  if (!/^[1-9]\d?$/.test(n) || Number(n) > review.rows.length) return notFound();
  if (review.endedOn) return reply({ error: "Your access ended." }, 403);
  if (failsAsSample(account, attempt, Number(n))) return reply({ error: "Try again." }, 503);
  return reply(review.question(Number(n)));
}
