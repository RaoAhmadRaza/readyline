import { notFound, ownSet, reply } from "@/mocks/practice/http";
import { doneUrlOf, finishSet } from "@/mocks/practice/store";

/** POST → { doneUrl }, also when it's repeated. No score: screen 20 loads that. */
export async function POST(_request: Request, ctx: RouteContext<"/api/practice/[set]/finish">) {
  const own = await ownSet((await ctx.params).set);
  if (!own) return notFound();
  return finishSet(own.set) ? reply({ doneUrl: doneUrlOf(own.set) }) : reply({ error: "Some questions aren't answered." }, 409);
}
