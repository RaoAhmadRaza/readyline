import { NextResponse, type NextRequest } from "next/server";
import { QUESTION_BANK } from "@/config/questionBank";
import { getExamPage } from "@/data/exams/pages";
import type { Account } from "@/mocks/auth";
import { settingsOf } from "@/mocks/account/settings";
import { currentAccount } from "@/mocks/learner";
import { mockItems } from "@/mocks/mock-exam/bank";
import { mockHistory } from "@/mocks/mock-exam/history";
import { badRequest, jsonBody, notFound, reply } from "@/mocks/mock-exam/http";
import { accessOf } from "@/mocks/mock-exam/list";
import { hasSample, newSample, startMock, type SampleOptions } from "@/mocks/mock-exam/store";

const isNumbers = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((n) => Number.isInteger(n) && n >= 1 && n <= QUESTION_BANK.questionsPerMock);

const urlOf = ({ exam, id }: { exam: string; id: string }) => `/exams/${exam}/mocks/${id}`;

/** The page said which mock it would start, so one left open since yesterday can't start another. Access is checked every time. */
function start(account: Account, slug: unknown, number: unknown) {
  if (typeof slug !== "string" || typeof number !== "number" || !Number.isInteger(number) || number < 1) return badRequest();
  const exam = getExamPage(slug);
  if (!exam) return notFound();
  if (!accessOf(account, slug)) return reply({ reason: "access" }, 403);
  if (mockItems(slug).length === 0) return notFound();
  const started = startMock(account.id, slug, number, mockHistory(account, exam).started + 1, settingsOf(account.id).extraTime);
  if ("refused" in started) return reply({ reason: started.refused }, 409);
  return reply({ url: urlOf(started.attempt) }, started.isNew ? 201 : 200);
}

/**
 * POST { exam, number } → { url } of the mock it started, or of the same one when it is already open.
 * POST { secondsLeft?, blank?, flagged? } → { url } of a fresh sample.
 * Development only, both: the questions are drafts and must not ship.
 */
export async function POST(request: NextRequest) {
  const account = await currentAccount();
  if (!hasSample() || !account) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  if ("exam" in body) return start(account, body.exam, body.number);
  const { secondsLeft, blank, flagged } = body;
  if (secondsLeft !== undefined && (typeof secondsLeft !== "number" || !Number.isFinite(secondsLeft))) return badRequest();
  if ((blank !== undefined && !isNumbers(blank)) || (flagged !== undefined && !isNumbers(flagged))) return badRequest();
  return reply({ url: urlOf(newSample(account.id, { secondsLeft, blank, flagged } as SampleOptions)) });
}
