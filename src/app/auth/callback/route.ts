import { NextResponse, type NextRequest } from "next/server";
import { redeemSignInLink, sessionCookie } from "@/mocks/auth";

const redirectTo = (request: NextRequest, path: string) => {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  // The token is in this URL: don't pass it on as a referrer.
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
};

/** GET ?token= from the emailed link: signs in, moves the guest's plan and answers in, then goes home. */
export function GET(request: NextRequest) {
  const redeemed = redeemSignInLink(request.nextUrl.searchParams.get("token") ?? "");
  if (!redeemed) return redirectTo(request, "/auth/link-expired");
  const { pendingExam, sessionToken } = redeemed;
  const response = redirectTo(
    request,
    pendingExam ? `/auth/replace-plan?exam=${encodeURIComponent(pendingExam)}` : "/home?migrated=1#plan",
  );
  response.cookies.set(sessionCookie(sessionToken));
  return response;
}
