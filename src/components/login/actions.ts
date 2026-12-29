"use server";

import { cookies, headers } from "next/headers";
import { GUEST_COOKIE } from "@/data/checks/sessionStore";
import { SITE_URL } from "@/data/exams/pages";
import { isEmail } from "@/lib/emailLink";
import { nextPath } from "@/lib/nextPath";
import { visitorIp } from "@/lib/request";
import { requestSignInLink } from "@/mocks/auth";
import { guestCookie, guestFrom } from "@/mocks/guest";
import { FROM_API, type LinkStart } from "./linkRules";

const MOST_CHARACTERS = 254;

/** The login form without JavaScript. With it, the browser posts to /api/auth/email-link instead. */
export async function loginAction(_previous: LinkStart, form: FormData): Promise<LinkStart> {
  const sent = form.get("email");
  const email = typeof sent === "string" ? sent.trim() : "";
  const isValid: boolean = isEmail(email);
  if (!isValid) return { email: email.slice(0, MOST_CHARACTERS), error: "format", sentAt: null };

  const jar = await cookies();
  const { guestId, isNew } = guestFrom(jar.get(GUEST_COOKIE)?.value);
  if (isNew) jar.set(guestCookie(guestId));
  const head = await headers();
  const result = await requestSignInLink({
    email,
    guestId,
    planId: null,
    next: nextPath(form.get("next")),
    intent: "log-in",
    // As in the route: in production never the request's own headers.
    origin: process.env.NODE_ENV === "production" ? SITE_URL : (head.get("origin") ?? SITE_URL),
    ip: visitorIp({ headers: head }),
  });
  return result.ok ? { email, error: null, sentAt: Date.now() } : { email, error: FROM_API[result.error], sentAt: null };
}
