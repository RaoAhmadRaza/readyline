// Words and types the email link form shares with its server action.
import type { EmailLinkError } from "@/lib/emailLink";

export type ErrorKind = "format" | "server" | "rate";
export const ERRORS: Record<ErrorKind, string> = {
  format: "That email doesn’t look right.",
  server: "We couldn’t send the email. Try again in a minute.",
  rate: "Too many tries. Wait a few minutes.",
};
export const FROM_API: Record<EmailLinkError, ErrorKind> = { invalid_email: "format", send_failed: "server", rate_limited: "rate" };

/** What a form post without JavaScript already did. */
export type LinkStart = { email: string; error: ErrorKind | null; sentAt: number | null };

export const NOTHING_YET: LinkStart = { email: "", error: null, sentAt: null };
