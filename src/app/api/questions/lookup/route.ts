import type { NextRequest } from "next/server";
import { isRef, normalizeRef } from "@/components/contact/rules";
import { firstLine } from "@/components/report/logic";
import { hashed, memory, questionsByRef } from "@/mocks/reports";

/** Enough for typing slips; far too few to walk through the bank code by code. */
const PER_IP_PER_HOUR = 30;

/** GET /api/questions/lookup?ref=B2C-0142 → the question's first line, for a report started on /contact. Never options or answers. */
export async function GET(request: NextRequest) {
  const ref = normalizeRef((request.nextUrl.searchParams.get("ref") ?? "").slice(0, 20));
  if (!isRef(ref)) return Response.json({ success: false, error: "Bad code." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  if (!memory.limiter.allow(`lookup:${hashed(ip)}`, PER_IP_PER_HOUR, Date.now())) {
    return Response.json({ success: false, error: "Too many lookups." }, { status: 429 });
  }
  const question = questionsByRef(ref)[0];
  if (!question) return Response.json({ success: false, error: "Not found." }, { status: 404 });
  return Response.json({ success: true, stem: firstLine(question.text), version: question.version });
}
