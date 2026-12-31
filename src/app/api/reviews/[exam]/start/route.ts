import { NextResponse, type NextRequest } from "next/server";
import type { StartBody } from "@/components/reviews/types";
import { getExamPage } from "@/data/exams/pages";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, notFound, reply } from "@/mocks/practice/http";
import { hasSample } from "@/mocks/practice/store";
import { startReviews } from "@/mocks/reviews/page";

function parse({ from, limit, section }: Record<string, unknown>): StartBody | null {
  if (from === "due" && (limit === undefined || (typeof limit === "number" && Number.isInteger(limit) && limit > 0))) return { from, limit };
  if (from === "mistakes" && (section === undefined || typeof section === "string")) return { from, section };
  return null;
}

/**
 * POST { from: "due", limit? } or { from: "mistakes", section? } → { url } of a new practice set. 409: nothing is left.
 * The server picks the questions, so a page left open can't start what is already done. Development only: the questions are drafts.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/reviews/[exam]/start">) {
  const account = await currentAccount();
  const exam = getExamPage((await ctx.params).exam);
  if (!hasSample() || !account || !exam) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const parsed = parse(body);
  if (!parsed) return badRequest();
  const url = startReviews(account, exam, parsed);
  return url ? reply({ url }, 201) : reply({ error: "Nothing is left to do." }, 409);
}
