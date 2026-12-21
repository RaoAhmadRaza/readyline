import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { isUuid } from "./logic";

const COOKIE = "rl_guest";
const YEAR_S = 60 * 60 * 24 * 365;

/** The anonymous guest id from the httpOnly cookie, or the page's localStorage copy when the cookie is gone. */
export function guestFrom(request: NextRequest, fallback?: unknown): string | null {
  const cookie = request.cookies.get(COOKIE)?.value;
  if (isUuid(cookie)) return cookie;
  return isUuid(fallback) ? fallback : null;
}

export function setGuest<T>(response: NextResponse<T>, guestId: string) {
  response.cookies.set(COOKIE, guestId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: YEAR_S });
  return response;
}
