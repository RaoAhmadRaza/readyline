import { NextResponse, type NextRequest } from "next/server";
import { parseInputs, WEEKDAYS } from "@/components/plan/logic";
import { SESSION_COOKIE } from "@/config/cookies";
import { getOpenExam } from "@/data/exams/pages";
import { makeAccountPlan } from "@/mocks/accountPlan";
import { accountForSession } from "@/mocks/auth";
import { examCookie } from "@/mocks/learner";

const answer = (status: number, body: object) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** POST { exam, check, examDate | null, minutesByWeekday, timeZone, today } → 201. Saves the plan to the signed-in account. */
export async function POST(request: NextRequest) {
  // JSON only: another site's form can't send it without asking first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return answer(415, { error: "Send JSON." });
  const account = accountForSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!account) return answer(401, { error: "Log in first." });
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) return answer(400, { error: "Send a JSON object." });
  const { exam: slug, check, examDate, minutesByWeekday, timeZone, today } = body as Record<string, unknown>;

  const exam = typeof slug === "string" ? getOpenExam(slug) : undefined;
  if (!exam) return answer(404, { error: "Unknown exam." });
  const minutes = (typeof minutesByWeekday === "object" ? minutesByWeekday : null) as Record<string, unknown> | null;
  const inputs = parseInputs({
    examDate,
    noDate: examDate === null,
    minutes: Object.fromEntries(WEEKDAYS.map((day) => [day, minutes?.[day]])),
    timeZone,
  });
  if (!inputs) return answer(400, { error: "Send a valid time zone." });
  const errors = makeAccountPlan(account, exam, inputs, check, today);
  if (errors) return answer(422, { errors });
  const response = answer(201, { saved: true });
  response.cookies.set(examCookie(exam.slug));
  return response;
}
