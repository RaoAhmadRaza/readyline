import { NextResponse, type NextRequest } from "next/server";
import { emptyMinutes } from "@/components/plan/logic";
import { checkQuestions } from "@/data/checks";
import { getExamPage } from "@/data/exams/pages";
import { nextPath } from "@/lib/nextPath";
import { signInCookies, signInForDev } from "@/mocks/auth";
import { SAMPLE_EMAIL } from "@/mocks/learner";
import { trustedToday } from "@/mocks/plan";
import { accountCheck, newPlan } from "@/mocks/planStore";

const EXAM = "b2c-commerce-developer";
const TIME_ZONE = "Asia/Karachi";
const EXAM_DATE = "2027-01-24";
/** 6 of 10, in the check's order. */
const RIGHT = [true, true, true, true, false, false, true, false, false, true];

/** The sample learner of docs/screens/SIGNED-IN.md: a 6 of 10 check, and the plan it leads to. */
function sampleLearner() {
  const exam = getExamPage(EXAM)!;
  const at = new Date().toISOString();
  const answers = Object.fromEntries(checkQuestions(EXAM).slice(0, RIGHT.length).map(({ id }, i) => [id, { correct: RIGHT[i], dontKnow: false, at }]));
  const today = trustedToday(TIME_ZONE);
  const hasDate = EXAM_DATE > today;
  const minutes = { ...emptyMinutes(), mon: 45, tue: 45, wed: 0, thu: 45, fri: 30, sat: 120, sun: 120 } as const;
  const inputs = { examDate: hasDate ? EXAM_DATE : null, noDate: !hasDate, minutes, timeZone: TIME_ZONE };
  return { checks: { [EXAM]: answers }, plans: { [EXAM]: newPlan(exam, SAMPLE_EMAIL, inputs, accountCheck(exam, answers), today) } };
}

/** GET /dev/sign-in?next=/home: signed in as the sample learner in one step, on a development server only. */
export function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse("Not found", { status: 404 });
  const next = nextPath(request.nextUrl.searchParams.get("next")) ?? "/home";
  const response = NextResponse.redirect(new URL(next, request.url), 303);
  for (const cookie of signInCookies(signInForDev(SAMPLE_EMAIL, sampleLearner()))) response.cookies.set(cookie);
  return response;
}
