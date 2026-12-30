// What the Account page's routes share: the learner, their exam and the sample on the page. Server only.
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getExamPage } from "@/data/exams/pages";
import { currentAccount } from "@/mocks/learner";
import { jsonBody, reply } from "@/mocks/mock-exam/http";
import { accountSample, failsNow } from "./facts";

/** The signed-in learner and the JSON they sent, or the response that refuses it. */
export async function accountRequest(request: NextRequest) {
  const account = await currentAccount();
  if (!account) return reply({ error: "Log in first." }, 401);
  const body = await jsonBody(request);
  return body instanceof NextResponse ? body : { account, body };
}

/** The same, about one exam: the body names it, and the sample if one is shown. */
export async function examRequest(request: NextRequest) {
  const asked = await accountRequest(request);
  if (asked instanceof NextResponse) return asked;
  const exam = typeof asked.body.exam === "string" ? getExamPage(asked.body.exam) : undefined;
  if (!exam) return reply({ error: "Unknown exam." }, 404);
  const sample = accountSample(exam.slug, asked.body.sample);
  if (asked.body.preview !== true && failsNow(asked.account, sample)) return reply({ error: "This sample fails once." }, 500);
  return { ...asked, exam, sample };
}
