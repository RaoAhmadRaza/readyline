import { NextResponse, type NextRequest } from "next/server";
import { examRequest } from "@/mocks/account/http";
import { badRequest, reply } from "@/mocks/mock-exam/http";
import { tickReading } from "@/mocks/my-plan/facts";

/** PUT { exam, plan, task, isDone } → { saved: true }: ticks a reading task. 409 when the plan has changed since the page was read. */
export async function PUT(request: NextRequest) {
  const asked = await examRequest(request);
  if (asked instanceof NextResponse) return asked;
  const { account, exam, sample, body } = asked;
  const { plan, task, isDone } = body;
  if (typeof plan !== "string" || typeof task !== "string" || typeof isDone !== "boolean") return badRequest();
  const result = tickReading(account, exam, sample, plan, task, isDone);
  return result === "saved" ? reply({ saved: true }) : reply({ error: "This plan has changed." }, 409);
}
