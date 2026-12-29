import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { afterLogin } from "@/lib/afterLogin";
import { redeemSignInLink, signInCookies } from "@/mocks/auth";

const redirectTo = (request: NextRequest, path: string) => {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  // The token is in this URL: don't pass it on as a referrer.
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
};

/** GET ?token= from the emailed link: signs in, moves the guest's plan and answers in, then goes where afterLogin() says. */
export function GET(request: NextRequest) {
  const redeemed = redeemSignInLink(request.nextUrl.searchParams.get("token") ?? "");
  if (!redeemed) return redirectTo(request, "/auth/link-expired");
  // Opened on another device than it was asked for on: nothing moved from here, so nothing here may be cleared.
  const isSameDevice = request.cookies.get(GUEST_COOKIE)?.value === redeemed.guestId;
  const response = redirectTo(request, afterLogin({ ...redeemed, moved: isSameDevice ? redeemed.moved : null }));
  for (const cookie of signInCookies(redeemed.sessionToken)) response.cookies.set(cookie);
  return response;
}

/** Mail scanners ask for the headers first. Next would answer with GET, and spend the link. */
export const HEAD = () => new Response(null, { headers: { "Cache-Control": "no-store" } });
