import { NextResponse, type NextRequest } from "next/server";
import { parseInputs, WEEKDAYS } from "@/components/plan/logic";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { getExamPage } from "@/data/exams/pages";
import { guestCheck, guestCookie, guestFrom } from "@/mocks/guest";
import { buildPlan, MOCK_DELAY_MS } from "@/mocks/plan";

/** POST { exam, checkSessionId, check, examDate | null, minutesByWeekday, timeZone, today } → { planId, planUrl }. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const json: unknown = await request.json();
    if (typeof json !== "object" || json === null) throw new Error("not an object");
    body = json as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Send a JSON object." }, { status: 400 });
  }

  const exam = typeof body.exam === "string" ? getExamPage(body.exam) : undefined;
  if (!exam) return Response.json({ error: "Unknown exam." }, { status: 404 });
  const minutes = typeof body.minutesByWeekday === "object" && body.minutesByWeekday !== null ? body.minutesByWeekday : {};
  const inputs = parseInputs({
    examDate: body.examDate,
    noDate: body.examDate === null,
    minutes: Object.fromEntries(WEEKDAYS.map((day) => [day, (minutes as Record<string, unknown>)[day]])),
    timeZone: body.timeZone,
  });
  if (!inputs) return Response.json({ error: "Send a valid time zone." }, { status: 400 });

  const { guestId, isNew } = guestFrom(request.cookies.get(GUEST_COOKIE)?.value);
  const result = buildPlan(exam, inputs, { guestId, check: guestCheck(exam, guestId, body.check) }, body.today);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });
  // ponytail: mock only. With Supabase: read the check by checkSessionId for this guest, and rate-limit this route.
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
  const response = NextResponse.json({ planId: result.planId, planUrl: result.planUrl });
  if (isNew) response.cookies.set(guestCookie(guestId));
  return response;
}
