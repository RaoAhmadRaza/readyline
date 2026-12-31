import type { NextRequest } from "next/server";
import type { NumberedQuestion } from "@/components/mock-exam/types";
import { currentAccount } from "@/mocks/learner";
import { badRequest, notFound, reply } from "@/mocks/mock-exam/http";
import { isClosed } from "@/mocks/mock-exam/review";
import { getAttempt } from "@/mocks/mock-exam/store";

const MAX_COUNT = 10;

/** GET ?from=23&count=5 → { questions }. Text and this attempt's option order, without a section or any answer data. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/mocks/[attempt]/questions">) {
  const account = await currentAccount();
  const attempt = account && getAttempt((await ctx.params).attempt, account.id);
  if (!attempt) return notFound();
  if (isClosed(account, attempt)) return reply({ error: "Your access ended." }, 403);
  const from = Number(request.nextUrl.searchParams.get("from"));
  const count = Number(request.nextUrl.searchParams.get("count"));
  if (!Number.isInteger(from) || !Number.isInteger(count) || from < 1 || count < 1 || count > MAX_COUNT) return badRequest();
  const questions: NumberedQuestion[] = attempt.served.slice(from - 1, from - 1 + count).map(({ question }, i) => ({ n: from + i, question }));
  return reply({ questions });
}
