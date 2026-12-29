// Screen 8: the email sign-in link's shared rules, for the offer card and the server. Pure and import-free.

/** PROPOSAL: the link works for 1 hour. */
export const LINK_TTL_MS = 60 * 60 * 1000;
/** PROPOSAL: 5 sends per hour, per email and per device. */
export const RATE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 };
/** PROPOSAL: 30 sends per hour from one network address, which an office may share. */
export const ADDRESS_RATE_LIMIT = { max: 30, windowMs: 60 * 60 * 1000 };
/** "Send again" waits this long after a send. */
export const RESEND_SECONDS = 30;

export type EmailLinkError = "invalid_email" | "send_failed" | "rate_limited";

// Deliberately loose: one @, a dot in the domain, no spaces. The link itself proves the address.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
export const isEmail = (value: unknown): value is string => typeof value === "string" && value.length <= 254 && EMAIL.test(value.trim());

/** "a***@gmail.com": the first character, then the domain. */
export function maskEmail(email: string) {
  const [local, domain] = email.trim().split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}
