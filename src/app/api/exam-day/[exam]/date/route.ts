import { NextResponse, type NextRequest } from "next/server";
import { getExamPage } from "@/data/exams/pages";
import { examDaySample, moveExamDate } from "@/mocks/exam-day/facts";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, reply } from "@/mocks/mock-exam/http";

/** PUT { examDate: "2027-02-07" | null, sample? } → { saved: true }. 422 { date } when the date can't be used, 409 without a plan. */
export async function PUT(request: NextRequest, { params }: RouteContext<"/api/exam-day/[exam]/date">) {
  const account = await currentAccount();
  if (!account) return reply({ error: "Log in first." }, 401);
  const exam = getExamPage((await params).exam);
  if (!exam) return reply({ error: "Unknown exam." }, 404);
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const { examDate } = body;
  if (examDate !== null && typeof examDate !== "string") return badRequest();
  const result = moveExamDate(account, exam, examDaySample(account, exam.slug, body.sample), examDate);
  if (result === "no-plan") return reply({ error: "No plan yet." }, 409);
  return result === "saved" ? reply({ saved: true }) : reply({ date: result }, 422);
}
