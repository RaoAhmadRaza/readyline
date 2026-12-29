import type { NextRequest } from "next/server";
import type { NumberedQuestion } from "@/components/mock-exam/types";
import { badRequest, notFound, ownAttempt, reply } from "@/mocks/mock-exam/http";

const MAX_COUNT = 10;

/** GET ?from=23&count=5 → { questions }. Text and this attempt's option order, without a section or any answer data. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/mocks/[attempt]/questions">) {
  const attempt = await ownAttempt((await ctx.params).attempt);
  if (!attempt) return notFound();
  const from = Number(request.nextUrl.searchParams.get("from"));
  const count = Number(request.nextUrl.searchParams.get("count"));
  if (!Number.isInteger(from) || !Number.isInteger(count) || from < 1 || count < 1 || count > MAX_COUNT) return badRequest();
  const questions: NumberedQuestion[] = attempt.served.slice(from - 1, from - 1 + count).map(({ question }, i) => ({ n: from + i, question }));
  return reply({ questions });
}
