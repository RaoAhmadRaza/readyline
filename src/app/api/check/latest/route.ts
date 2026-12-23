import type { NextRequest } from "next/server";
import { checkBanks } from "@/data/checks";
import { GUEST_COOKIE, latestSession } from "@/data/checks/sessionStore";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** This guest's latest check for one exam, with its answers: the result page's fallback when the device copy is gone. */
export async function GET(request: NextRequest) {
  const exam = request.nextUrl.searchParams.get("exam") ?? "";
  if (!Object.hasOwn(checkBanks, exam)) return Response.json({ error: "Unknown exam." }, { status: 400 });
  const guestId = request.cookies.get(GUEST_COOKIE)?.value ?? "";
  const session = UUID.test(guestId) ? latestSession(guestId, exam) : null;
  if (!session) return Response.json({ error: "No check found." }, { status: 404 });
  return Response.json({ session }, { headers: { "Cache-Control": "private, no-store" } });
}
