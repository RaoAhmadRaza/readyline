import { NextResponse, type NextRequest } from "next/server";
import type { PracticeAnswer } from "@/components/practice/types";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, notFound, ownSet, reply } from "@/mocks/practice/http";
import { answer, questionAt } from "@/mocks/practice/store";
import { tickReviews } from "@/mocks/reviews/page";
import { validateBody } from "@/mocks/verdict";

/** POST { n, selected, dontKnow } → CheckResult and the stored `selected`: the first answer sent counts. Practice style only. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/practice/[set]/answer">) {
  const own = await ownSet((await ctx.params).set);
  if (!own) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  if (own.set.style === "exam") return reply({ error: "Answers come at the end of this set." }, 409);
  const found = questionAt(own.set, body.n as number);
  if (!found || validateBody(found.question, body)) return badRequest();
  const result = answer(own.set, body as PracticeAnswer);
  const account = await currentAccount();
  if (account) tickReviews(account, own.set);
  return reply(result);
}
