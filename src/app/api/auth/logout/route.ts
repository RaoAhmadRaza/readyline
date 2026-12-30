import { NextResponse, type NextRequest } from "next/server";
import { EXAM_COOKIE, HOME_CLOSED_COOKIE, SESSION_COOKIE, SIGNED_IN_COOKIE } from "@/config/cookies";
import { isOwnSite } from "@/lib/request";
import { accountForSession, endEverySession, endSession } from "@/mocks/auth";

/** The button "Log out on every device" sends everywhere=1. The menu sends no form at all. */
async function isEverywhere(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return false;
  return (await request.formData()).get("everywhere") === "1";
}

/** The log-out form, with or without JavaScript: ends the session, clears its cookies, then the landing page. */
export async function POST(request: NextRequest) {
  if (!isOwnSite(request)) return NextResponse.json({ error: "Log out from Readyline itself." }, { status: 403 });
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const account = (await isEverywhere(request)) ? accountForSession(token) : null;
  if (account) endEverySession(account.id);
  endSession(token);
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  for (const name of [SESSION_COOKIE, SIGNED_IN_COOKIE, EXAM_COOKIE, HOME_CLOSED_COOKIE]) response.cookies.delete(name);
  return response;
}
