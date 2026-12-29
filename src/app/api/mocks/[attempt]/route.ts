import { notFound, ownAttempt, reply } from "@/mocks/mock-exam/http";
import { toSession } from "@/mocks/mock-exam/store";

/** GET → MockSession: answers, flags and the clock. Never a right answer, a score or a section. */
export async function GET(_request: Request, ctx: RouteContext<"/api/mocks/[attempt]">) {
  const attempt = await ownAttempt((await ctx.params).attempt);
  return attempt ? reply(toSession(attempt)) : notFound();
}
