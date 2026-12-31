import { NextResponse, type NextRequest } from "next/server";
import { parseMinutes, WEEKDAYS, type MinutesByDay } from "@/components/plan/logic";
import { planSample } from "@/mocks/account/facts";
import { examRequest } from "@/mocks/account/http";
import { changePlan, changeTimeZone, type NewDays } from "@/mocks/account/plan";
import { badRequest, reply } from "@/mocks/mock-exam/http";

/** Every day of the week, or null. A day nobody chose a time for is null, and the plan's own check refuses it. */
function minutesIn(value: unknown): MinutesByDay | null {
  if (typeof value !== "object" || value === null) return null;
  const sent = value as Record<string, unknown>;
  return Object.fromEntries(WEEKDAYS.map((day) => [day, parseMinutes(sent[day])])) as MinutesByDay;
}

function daysIn({ examDate, minutes, mode }: Record<string, unknown>): NewDays | null {
  if (mode === "focus") return { mode };
  if (examDate === null || typeof examDate === "string") return { examDate };
  const parsed = minutesIn(minutes);
  return parsed && { minutes: parsed };
}

/**
 * PUT { exam, examDate: "2027-01-31" | null }, { exam, minutes: { mon: 45, … } } or { exam, mode: "focus" } → { changes }: what
 * moved. With `preview: true` nothing is saved. PUT { exam, timeZone } → { saved: true }. 422 { errors } when an answer can't be used,
 * 409 without a plan.
 */
export async function PUT(request: NextRequest) {
  const asked = await examRequest(request);
  if (asked instanceof NextResponse) return asked;
  const { account, exam, body } = asked;
  const sample = planSample(asked.sample);
  const noPlan = () => reply({ error: "No plan yet." }, 409);

  if (typeof body.timeZone === "string") {
    const result = changeTimeZone(account, exam, sample, body.timeZone);
    if (result === "no-plan") return noPlan();
    return result === "saved" ? reply({ saved: true }) : badRequest();
  }
  const days = daysIn(body);
  if (!days) return badRequest();
  const result = changePlan(account, exam, sample, days, body.preview === true);
  if ("refused" in result) return noPlan();
  return "errors" in result ? reply(result, 422) : reply(result);
}
