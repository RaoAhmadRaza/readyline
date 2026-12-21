import { NextResponse, type NextRequest } from "next/server";
import { guestFrom } from "@/mocks/check/guest";
import { getSession } from "@/mocks/check/store";

/** GET → the guest's CheckSession. Answers appear only for questions already checked. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/check/[session]">) {
  const session = getSession((await ctx.params).session, guestFrom(request));
  return session ? NextResponse.json(session) : NextResponse.json({ error: "Unknown check." }, { status: 404 });
}
