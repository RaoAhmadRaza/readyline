import { NextResponse, type NextRequest } from "next/server";
import { getExamPage } from "@/data/exams/pages";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, notFound, reply } from "@/mocks/practice/http";
import { setSaved } from "@/mocks/reviews/page";

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const isTime = (value: unknown): value is string => typeof value === "string" && ISO_TIME.test(value) && !Number.isNaN(Date.parse(value));

/** PUT { id, savedAt } → { ok }. `savedAt: null` removes the question; its old time puts it back where it was. Safe to repeat. */
export async function PUT(request: NextRequest, ctx: RouteContext<"/api/reviews/[exam]/saved">) {
  const account = await currentAccount();
  const exam = getExamPage((await ctx.params).exam);
  if (!account || !exam) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const { id, savedAt } = body;
  if (typeof id !== "string" || (savedAt !== null && !isTime(savedAt))) return badRequest();
  return setSaved(account.id, exam.slug, id, savedAt) ? reply({ ok: true }) : notFound();
}
