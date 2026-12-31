import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_COOKIES, SESSION_COOKIE } from "@/config/cookies";
import { isOwnSite } from "@/lib/request";
import { accountForSession, changeEmail } from "@/mocks/auth";

/** The button on /auth/new-email. A form, so it works without JavaScript, and a mail scanner that opens the link can't press it. */
export async function POST(request: NextRequest) {
  if (!isOwnSite(request)) return NextResponse.json({ error: "Open the link from your email." }, { status: 403 });
  const token = (await request.formData()).get("token");
  const result = typeof token === "string" ? changeEmail(token) : "expired";
  const response = NextResponse.redirect(new URL(`/auth/new-email?done=${result}`, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  // Every login of the account has ended. If this browser is logged in to another one, that login stays.
  if (result === "changed" && !accountForSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    for (const name of LOGIN_COOKIES) response.cookies.delete(name);
  }
  return response;
}
