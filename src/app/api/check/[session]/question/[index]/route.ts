import { NextResponse, type NextRequest } from "next/server";
import { guestFrom } from "@/mocks/check/guest";
import { getSession, questionAt } from "@/mocks/check/store";

/** GET → QuestionPublic: text and this session's option order. Never any answer data. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/check/[session]/question/[index]">) {
  const params = await ctx.params;
  const session = getSession(params.session, guestFrom(request));
  if (!session) return NextResponse.json({ error: "Unknown check." }, { status: 404 });
  const index = Number(params.index);
  const question = Number.isInteger(index) ? questionAt(session, index) : null;
  return question ? NextResponse.json(question) : NextResponse.json({ error: "No such question." }, { status: 404 });
}
