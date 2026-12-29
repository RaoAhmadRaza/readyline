import { NextResponse, type NextRequest } from "next/server";
import { badRequest, jsonBody, notFound, ownAttempt, reply } from "@/mocks/mock-exam/http";
import { parseChanges } from "@/mocks/mock-exam/logic";
import { finishAttempt, resultUrlOf, saveChanges, statusOf } from "@/mocks/mock-exam/store";

/** POST { changes, reason: "submit" | "time" } → { resultUrl }, also when it's repeated. No score: the result page loads that. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/mocks/[attempt]/finish">) {
  const attempt = await ownAttempt((await ctx.params).attempt);
  if (!attempt) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const changes = parseChanges(body.changes, attempt.served);
  if (!changes || (body.reason !== "submit" && body.reason !== "time")) return badRequest();
  if (!attempt.result) {
    saveChanges(attempt.id, changes);
    // The page's clock ran ahead: it asks again at the real end.
    if (body.reason === "time" && statusOf(attempt) === "running") return reply({ now: Date.now(), endsAt: attempt.endsAt }, 409);
    finishAttempt(attempt.id);
  }
  return reply({ resultUrl: resultUrlOf(attempt) });
}
