import { currentAccount } from "@/mocks/learner";
import { notFound, ownSet, reply } from "@/mocks/practice/http";
import { tickPlan } from "@/mocks/practice/plan";
import { doneUrlOf, finishSet } from "@/mocks/practice/store";

/** POST → { doneUrl }, also when it's repeated. No score: screen 20 loads that. */
export async function POST(_request: Request, ctx: RouteContext<"/api/practice/[set]/finish">) {
  const own = await ownSet((await ctx.params).set);
  if (!own) return notFound();
  if (!finishSet(own.set)) return reply({ error: "Some questions aren't answered." }, 409);
  const account = await currentAccount();
  if (account) tickPlan(account, own.set);
  return reply({ doneUrl: doneUrlOf(own.set) });
}
