import { NextResponse, type NextRequest } from "next/server";
import { currentAccount } from "@/mocks/learner";
import { badRequest, jsonBody, notFound, reply } from "@/mocks/mock-exam/http";
import { hasSample, newSample, type SampleOptions } from "@/mocks/mock-exam/store";
import { QUESTION_BANK } from "@/config/questionBank";

const isNumbers = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((n) => Number.isInteger(n) && n >= 1 && n <= QUESTION_BANK.questionsPerMock);

/** POST { secondsLeft?, blank?, flagged? } → { url } of a fresh sample. Development only: starting a real mock is screen 24. */
export async function POST(request: NextRequest) {
  const account = await currentAccount();
  if (!hasSample() || !account) return notFound();
  const body = await jsonBody(request);
  if (body instanceof NextResponse) return body;
  const { secondsLeft, blank, flagged } = body;
  if (secondsLeft !== undefined && (typeof secondsLeft !== "number" || !Number.isFinite(secondsLeft))) return badRequest();
  if ((blank !== undefined && !isNumbers(blank)) || (flagged !== undefined && !isNumbers(flagged))) return badRequest();
  const { exam, id } = newSample(account.id, { secondsLeft, blank, flagged } as SampleOptions);
  return reply({ url: `/exams/${exam}/mocks/${id}` });
}
