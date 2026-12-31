import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL } from "@/data/exams/pages";
import { isEmail } from "@/lib/emailLink";
import { visitorIp } from "@/lib/request";
import { accountRequest } from "@/mocks/account/http";
import { requestEmailChange } from "@/mocks/auth";
import { normalizeEmail } from "@/mocks/authRules";
import { reply } from "@/mocks/mock-exam/http";

/** POST { email } → 202 { sent: true } (+ devLink outside production). It never says whether the address has an account. */
export async function POST(request: NextRequest) {
  const asked = await accountRequest(request);
  if (asked instanceof NextResponse) return asked;
  const { account, body } = asked;
  if (!isEmail(body.email)) return reply({ error: "invalid_email" }, 422);
  if (normalizeEmail(body.email) === account.email) return reply({ error: "same_email" }, 422);
  const isProduction = process.env.NODE_ENV === "production";
  // In production the link uses the configured site URL, never the request's Host header.
  const result = await requestEmailChange(account, { email: body.email, origin: isProduction ? SITE_URL : request.nextUrl.origin, ip: visitorIp(request) });
  if (!result.ok) return reply({ error: result.error }, result.error === "rate_limited" ? 429 : 502);
  return reply({ sent: true, ...(isProduction ? {} : { devLink: result.link }) }, 202);
}
