import type { NextRequest } from "next/server";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { accountForSession, SESSION_COOKIE } from "@/mocks/auth";
import { getPlanRecord } from "@/mocks/planStore";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** GET → { plan } for the guest who made it. Signed-in visitors get 409 { redirect }: their plan lives on /home. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/plan/[id]">) {
  if (accountForSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    return Response.json({ redirect: "/home#plan" }, { status: 409, headers: NO_STORE });
  }
  const record = getPlanRecord((await params).id);
  // Someone else's plan reads as missing, so ids can't be probed.
  if (!record || record.guestId !== request.cookies.get(GUEST_COOKIE)?.value) {
    return Response.json({ error: "No plan found." }, { status: 404, headers: NO_STORE });
  }
  return Response.json({ plan: record.plan }, { headers: NO_STORE });
}
