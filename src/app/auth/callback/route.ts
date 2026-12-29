import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { afterLogin } from "@/lib/afterLogin";
import { isOwnSite } from "@/lib/request";
import { openSignInLink, redeemSignInLink, signInCookies } from "@/mocks/auth";

const EXPIRED = "/auth/link-expired";

const redirectTo = (request: NextRequest, path: string) => {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  // The token is in this URL: don't pass it on as a referrer.
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
};

/** Signs in, moves the guest's plan and answers in, then goes where afterLogin() says. */
function logIn(request: NextRequest, token: string) {
  const redeemed = redeemSignInLink(token);
  if (!redeemed) return redirectTo(request, EXPIRED);
  // Opened on another device than it was asked for on: nothing moved from here, so nothing here may be cleared.
  const isSameDevice = request.cookies.get(GUEST_COOKIE)?.value === redeemed.guestId;
  const response = redirectTo(request, afterLogin({ ...redeemed, moved: isSameDevice ? redeemed.moved : null }));
  for (const cookie of signInCookies(redeemed.sessionToken)) response.cookies.set(cookie);
  return response;
}

/** GET ?token= from the emailed link: logs in at once in the browser that asked for it. Any other browser is asked first. */
export function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const link = openSignInLink(token);
  if (!link) return redirectTo(request, EXPIRED);
  if (request.cookies.get(GUEST_COOKIE)?.value === link.guestId) return logIn(request, token);
  return redirectTo(request, `/auth/confirm?token=${encodeURIComponent(token)}`);
}

/** POST token: "Continue" on /auth/confirm. */
export async function POST(request: NextRequest) {
  if (!isOwnSite(request)) return NextResponse.json({ error: "Log in from Readyline itself." }, { status: 403 });
  const token = await request.formData().then((form) => form.get("token"), () => null);
  return logIn(request, typeof token === "string" ? token : "");
}
