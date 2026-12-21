import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { guestFrom, setGuest } from "@/mocks/check/guest";
import { startSession } from "@/mocks/check/store";

/**
 * POST { exam, retake?, restart?, guestId? } → CheckSession. Without retake or restart it resumes the guest's latest
 * session, so a learner whose storage was cleared mid-check carries on. The server picks the version: A, then B, then A.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof body?.exam !== "string") return NextResponse.json({ error: "Send { exam }." }, { status: 400 });
  const guestId = guestFrom(request, body.guestId) ?? randomUUID();
  const mode = body.retake === true ? "retake" : body.restart === true ? "restart" : "resume";
  const session = startSession(body.exam, guestId, mode);
  if (!session) return NextResponse.json({ error: "Unknown exam." }, { status: 404 });
  return setGuest(NextResponse.json(session), guestId);
}
