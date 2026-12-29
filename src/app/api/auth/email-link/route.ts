import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { SITE_URL } from "@/data/exams/pages";
import { isEmail, type EmailLinkError } from "@/lib/emailLink";
import { nextPath } from "@/lib/nextPath";
import { visitorIp } from "@/lib/request";
import { requestSignInLink } from "@/mocks/auth";
import { guestCookie, guestFrom } from "@/mocks/guest";
import { getPlanRecord, isGuestId } from "@/mocks/planStore";

const NO_STORE = { "Cache-Control": "no-store" };
const STATUS: Record<EmailLinkError | "bad_request" | "not_found", number> = {
  bad_request: 400,
  not_found: 404,
  invalid_email: 422,
  rate_limited: 429,
  send_failed: 502,
};
const fail = (error: keyof typeof STATUS) => NextResponse.json({ error }, { status: STATUS[error], headers: NO_STORE });

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  // JSON only: another site's form can't send it without asking first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  try {
    const json: unknown = await request.json();
    return typeof json === "object" && json !== null && !Array.isArray(json) ? (json as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * POST { email, intent: "save-plan", planId } or { email, intent: "log-in", next? } → 202 { sent: true } (+ devLink
 * outside production). The guest is the httpOnly cookie; a guestId in the body is ignored. A login with no guest cookie
 * gets one, so the send limit still counts per device.
 */
export async function POST(request: NextRequest) {
  const body = await readBody(request);
  const isLogin = body?.intent === "log-in";
  if (!body || typeof body.email !== "string") return fail("bad_request");
  if (!isLogin && (body.intent !== "save-plan" || typeof body.planId !== "string")) return fail("bad_request");
  if (!isEmail(body.email)) return fail("invalid_email");

  const sent = request.cookies.get(GUEST_COOKIE)?.value;
  const planId = isLogin ? null : String(body.planId);
  // No guest, someone else's plan and no plan all look the same.
  if (planId !== null && (!isGuestId(sent) || getPlanRecord(planId)?.guestId !== sent)) return fail("not_found");
  const { guestId, isNew } = guestFrom(sent);

  const result = await requestSignInLink({
    email: body.email,
    guestId,
    planId,
    next: isLogin ? nextPath(body.next) : null,
    intent: isLogin ? "log-in" : "save-plan",
    // In production the link uses the configured site URL, never the request's Host header.
    origin: process.env.NODE_ENV === "production" ? SITE_URL : request.nextUrl.origin,
    ip: visitorIp(request),
  });
  const devLink = result.ok && process.env.NODE_ENV !== "production" ? { devLink: result.link } : {};
  const response = result.ok ? NextResponse.json({ sent: true, ...devLink }, { status: 202, headers: NO_STORE }) : fail(result.error);
  if (isNew) response.cookies.set(guestCookie(guestId));
  return response;
}
