import { NextResponse, type NextRequest } from "next/server";
import { isAnswer, isMatch } from "@/components/exam-day/logic";
import type { Outcome } from "@/components/exam-day/types";
import { isIsoDate } from "@/components/plan/logic";
import { getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { examDaySample, saveOutcome } from "@/mocks/exam-day/facts";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, reply } from "@/mocks/mock-exam/http";

const isPercent = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 100;

/** Null: not something the page sends. Only what belongs to the answer is kept. */
function readOutcome(exam: ExamPageData, { answer, match, mayCount, sections }: Record<string, unknown>): Outcome | null {
  if (!isAnswer(answer) || (match !== null && !isMatch(match)) || typeof mayCount !== "boolean") return null;
  if (typeof sections !== "object" || sections === null) return null;
  const typed = Object.entries(sections);
  if (!typed.every(([name, percent]) => exam.sections.some((section) => section.name === name) && isPercent(percent))) return null;
  const hasPassed = answer === "passed";
  return {
    answer,
    match: hasPassed ? match : null,
    mayCount: hasPassed && mayCount,
    sections: answer === "not-this-time" ? (Object.fromEntries(typed) as Outcome["sections"]) : {},
  };
}

/** PUT { examDate, answer, match, mayCount, sections, sample? } → { saved: true }. The whole answer each time: the latest one wins. */
export async function PUT(request: NextRequest, { params }: RouteContext<"/api/exam-day/[exam]">) {
  const account = await currentAccount();
  if (!account) return reply({ error: "Log in first." }, 401);
  const exam = getExamPage((await params).exam);
  if (!exam) return reply({ error: "Unknown exam." }, 404);
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const outcome = readOutcome(exam, body);
  if (!outcome || !isIsoDate(body.examDate)) return badRequest();
  const result = saveOutcome(account, exam, examDaySample(account, exam.slug, body.sample), body.examDate, outcome);
  if (result === "date") return reply({ error: "This isn't your last exam date." }, 409);
  return result === "saved" ? reply({ saved: true }) : reply({ error: "Sample: saving failed." }, 500);
}
