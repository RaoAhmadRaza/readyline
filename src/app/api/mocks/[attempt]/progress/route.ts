import { NextResponse, type NextRequest } from "next/server";
import { badRequest, jsonBody, notFound, ownAttempt, reply } from "@/mocks/mock-exam/http";
import { parseChanges, parseCurrent } from "@/mocks/mock-exam/logic";
import { resultUrlOf, saveChanges, statusOf } from "@/mocks/mock-exam/store";

/** PUT { changes, current } → { now, endsAt, status }. The answer is the same whether a choice is right or wrong. */
export async function PUT(request: NextRequest, ctx: RouteContext<"/api/mocks/[attempt]/progress">) {
  const attempt = await ownAttempt((await ctx.params).attempt);
  if (!attempt) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const changes = parseChanges(body.changes, attempt.served);
  const current = parseCurrent(body.current, attempt.served.length);
  if (!changes || !current) return badRequest();
  if (attempt.result) return reply({ resultUrl: resultUrlOf(attempt) }, 409);
  saveChanges(attempt.id, changes, current);
  return reply({ now: Date.now(), endsAt: attempt.endsAt, status: statusOf(attempt) });
}
