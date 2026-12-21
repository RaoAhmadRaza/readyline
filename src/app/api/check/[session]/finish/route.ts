import { NextResponse, type NextRequest } from "next/server";
import type { FinishResponse } from "@/components/check/types";
import { guestFrom } from "@/mocks/check/guest";
import { finish, getSession } from "@/mocks/check/store";

/** POST → { resultUrl, score, topSection }, once all 10 answers are saved. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/check/[session]/finish">) {
  const session = getSession((await ctx.params).session, guestFrom(request));
  if (!session) return NextResponse.json({ error: "Unknown check." }, { status: 404 });
  const done: FinishResponse | null = finish(session);
  return done ? NextResponse.json(done) : NextResponse.json({ error: "Answer all 10 questions first." }, { status: 409 });
}
