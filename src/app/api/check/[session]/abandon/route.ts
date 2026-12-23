import type { NextRequest } from "next/server";
import { guestFrom } from "@/mocks/check/guest";
import { abandon } from "@/mocks/check/store";

/** "Start over" on the continue banner calls this, fire-and-forget, so the next check starts at question 1. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/check/[session]/abandon">) {
  const { session } = await ctx.params;
  if (!/^[\w-]{1,120}$/.test(session)) return Response.json({ error: "Unknown session." }, { status: 404 });
  abandon(session, guestFrom(request));
  return new Response(null, { status: 204 });
}
