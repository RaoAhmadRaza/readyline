import type { NextRequest } from "next/server";
import { validateDate } from "@/components/plan/logic";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { getExamPage } from "@/data/exams/pages";
import { trustedToday } from "@/mocks/plan";
import { getPlanRecord, rebuildPlan } from "@/mocks/planStore";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** POST { mode?: "focus", examDate?, fromToday?: true, today? } → { plan }: the same id, the next version, built from today. */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/plan/[id]/rebuild">) {
  const record = getPlanRecord((await params).id);
  const exam = record ? getExamPage(record.exam) : undefined;
  if (!record || !exam || record.guestId !== request.cookies.get(GUEST_COOKIE)?.value) {
    return Response.json({ error: "No plan found." }, { status: 404, headers: NO_STORE });
  }
  let body: Record<string, unknown>;
  try {
    const json: unknown = await request.json();
    if (typeof json !== "object" || json === null) throw new Error("not an object");
    body = json as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Send a JSON object." }, { status: 400, headers: NO_STORE });
  }
  const { mode, examDate } = body;
  if (mode !== undefined && mode !== "focus" && mode !== "normal") {
    return Response.json({ error: "Unknown mode." }, { status: 400, headers: NO_STORE });
  }
  const today = trustedToday(record.inputs.timeZone, body.today);
  if (examDate !== undefined && (typeof examDate !== "string" || validateDate(examDate, false, today) !== null)) {
    return Response.json({ error: "Pick a date from tomorrow, within 12 months." }, { status: 422, headers: NO_STORE });
  }
  const next = rebuildPlan(exam, record, today, { mode, examDate });
  return Response.json({ plan: next.plan }, { headers: NO_STORE });
}
