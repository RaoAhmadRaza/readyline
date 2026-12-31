import { notFound, ownSet, reply } from "@/mocks/practice/http";
import { toSession } from "@/mocks/practice/store";

/** GET → PracticeSession: where the learner is, flags and saved questions. An answer only for a question already checked. */
export async function GET(_request: Request, ctx: RouteContext<"/api/practice/[set]">) {
  const own = await ownSet((await ctx.params).set);
  return own ? reply(toSession(own.set, own.accountId)) : notFound();
}
