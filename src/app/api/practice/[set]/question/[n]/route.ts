import { notFound, ownSet, reply } from "@/mocks/practice/http";
import { questionAt } from "@/mocks/practice/store";

/** GET → { question, reviewDays? }. No answer, trap or deciding words. */
export async function GET(_request: Request, ctx: RouteContext<"/api/practice/[set]/question/[n]">) {
  const { set: id, n } = await ctx.params;
  const own = await ownSet(id);
  const found = own && questionAt(own.set, Number(n));
  return found ? reply(found) : notFound();
}
