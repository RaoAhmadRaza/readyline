// The anonymous guest id: an httpOnly cookie, set by the first route that needs one.
import { GUEST_COOKIE, latestSession } from "@/data/checks/sessionStore";
import type { ExamPageData } from "@/data/exams/types";
import { checkSummary, isGuestId } from "./planStore";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

export const guestCookie = (value: string) => ({
  name: GUEST_COOKIE,
  value,
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: YEAR_SECONDS,
});

/** This guest's id, or a new one the caller must set as the cookie. */
export function guestFrom(value: string | undefined) {
  return isGuestId(value) ? { guestId: value, isNew: false } : { guestId: crypto.randomUUID(), isNew: true };
}

/** The check the browser sent, else the server's latest copy for this guest. */
export const guestCheck = (exam: ExamPageData, guestId: string, sent: unknown) =>
  checkSummary(exam, sent) ?? checkSummary(exam, latestSession(guestId, exam.slug));
