import type { NextRequest } from "next/server";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { SITE_URL } from "@/data/exams/pages";
import { isEmail, type EmailLinkError } from "@/lib/emailLink";
import { requestSignInLink } from "@/mocks/auth";
import { getPlanRecord, isGuestId } from "@/mocks/planStore";

const NO_STORE = { "Cache-Control": "no-store" };
const STATUS: Record<EmailLinkError | "bad_request" | "not_found", number> = {
  bad_request: 400,
  not_found: 404,
  invalid_email: 422,
  rate_limited: 429,
  send_failed: 502,
};
const fail = (error: keyof typeof STATUS) => Response.json({ error }, { status: STATUS[error], headers: NO_STORE });

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const json: unknown = await request.json();
    return typeof json === "object" && json !== null && !Array.isArray(json) ? (json as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * POST { email, intent: "save-plan", planId } → 202 { sent: true } (+ devLink outside production).
 * The guest is the httpOnly cookie; a guestId in the body is ignored.
 */
export async function POST(request: NextRequest) {
  const body = await readBody(request);
  if (!body || body.intent !== "save-plan" || typeof body.planId !== "string" || typeof body.email !== "string") return fail("bad_request");
  if (!isEmail(body.email)) return fail("invalid_email");

  const guestId = request.cookies.get(GUEST_COOKIE)?.value;
  const plan = getPlanRecord(body.planId);
  // No guest, someone else's plan and no plan all look the same.
  if (!isGuestId(guestId) || !plan || plan.guestId !== guestId) return fail("not_found");

  // In production the link uses the configured site URL, never the request's Host header.
  const origin = process.env.NODE_ENV === "production" ? SITE_URL : request.nextUrl.origin;
  const result = await requestSignInLink({ email: body.email, guestId, plan, intent: "save-plan", origin });
  if (!result.ok) return fail(result.error);
  const devLink = process.env.NODE_ENV !== "production" ? { devLink: result.link } : {};
  return Response.json({ sent: true, ...devLink }, { status: 202, headers: NO_STORE });
}
