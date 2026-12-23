import { NextResponse, type NextRequest } from "next/server";
import { guestFrom } from "@/mocks/check/guest";
import { answer, getSession, questionAt } from "@/mocks/check/store";
import { validateBody } from "@/mocks/verdict";

const MAX_TIME_MS = 24 * 60 * 60 * 1000;

/** POST { questionId, selected, dontKnow, timeMs } → CheckResult and the stored `selected` (the first one sent counts), saved for this guest. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/check/[session]/answer">) {
  const session = getSession((await ctx.params).session, guestFrom(request));
  if (!session) return NextResponse.json({ error: "Unknown check." }, { status: 404 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const questionId = typeof body?.questionId === "string" ? body.questionId : "";
  const index = session.order.indexOf(questionId);
  if (index < 0) return NextResponse.json({ error: "That question isn't in this check." }, { status: 400 });
  const error = validateBody(questionAt(session, index)!, body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const timeMs = Number(body!.timeMs);
  if (!Number.isFinite(timeMs) || timeMs < 0) return NextResponse.json({ error: "timeMs must be a positive number." }, { status: 400 });

  const saved = answer(session, {
    questionId,
    selected: body!.selected as string[],
    dontKnow: body!.dontKnow as boolean,
    timeMs: Math.min(Math.round(timeMs), MAX_TIME_MS),
  });
  if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ ...saved.result, selected: saved.selected });
}
