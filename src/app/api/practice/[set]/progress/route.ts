import { NextResponse, type NextRequest } from "next/server";
import { badRequest, jsonBody, notFound, ownSet, reply } from "@/mocks/practice/http";
import { parseProgress, saveProgress } from "@/mocks/practice/store";

/** PUT { current?, flags?, saves?, answers? } → { ok }. `answers` in exam style only, and it says nothing about right or wrong. */
export async function PUT(request: NextRequest, ctx: RouteContext<"/api/practice/[set]/progress">) {
  const own = await ownSet((await ctx.params).set);
  if (!own) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const progress = parseProgress(own.set, body);
  if (!progress) return badRequest();
  saveProgress(own.set, own.accountId, progress);
  return reply({ ok: true });
}
