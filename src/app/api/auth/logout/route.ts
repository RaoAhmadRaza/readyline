import { NextResponse, type NextRequest } from "next/server";
import { EXAM_COOKIE, HOME_CLOSED_COOKIE, SESSION_COOKIE, SIGNED_IN_COOKIE } from "@/config/cookies";
import { isOwnSite } from "@/lib/request";
import { endSession } from "@/mocks/auth";

/** The log-out form, with or without JavaScript: ends the session, clears its cookies, then the landing page. */
export function POST(request: NextRequest) {
  if (!isOwnSite(request)) return NextResponse.json({ error: "Log out from Readyline itself." }, { status: 403 });
  endSession(request.cookies.get(SESSION_COOKIE)?.value);
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  for (const name of [SESSION_COOKIE, SIGNED_IN_COOKIE, EXAM_COOKIE, HOME_CLOSED_COOKIE]) response.cookies.delete(name);
  return response;
}
