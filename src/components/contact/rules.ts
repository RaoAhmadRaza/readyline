// The contact form's rules, shared by the browser and the server so they always agree. No runtime imports, so
// `node --test` loads it directly; the server passes in its config, clock, limiter and email sender.
import type { SupportConfig, Topic } from "@/config/support";

/** Exact copy, from the brief. */
export const MESSAGES = {
  email: "Enter an email we can reply to.",
  short: "Tell us a little more (20 characters or more).",
  long: "Shorten your message to send it.",
  ref: "Check the code. It looks like #B2C-0142.",
  limited: "You've sent several messages. We'll reply to those first.",
} as const;

/** Code points, so an emoji counts as one character on both sides. */
export const countChars = (text: string) => [...text].length;

/**
 * One plain address with a dot in the domain, so "ahmed@gmial" fails. Spaces around it are ignored.
 * No list or display-name syntax (",;<>" and the like), so it can only ever name one Reply-To.
 */
export const isEmail = (raw: string) => {
  const email = raw.trim();
  return email.length <= 254 && /^[^\s@,;<>"()[\]\\]+@[^\s@,;<>"()[\]\\]+\.[^\s@.,;<>"()[\]\\]+$/.test(email);
};

/** No CR or LF in anything that ends up in an email header. */
export const oneLine = (text: string) => text.replace(/[\r\n]+/g, "");

const REF = /^#[A-Z][A-Z0-9]*-(G\d{3}|\d{4})$/;
export const isRef = (ref: string) => REF.test(ref);

/**
 * "b2c0217", "#b2c-0217" and "B2C 0217" all become "#B2C-0217"; guide checks keep their G ("#B2C-G014").
 * Anything else comes back trimmed, unchanged, for the format check to catch.
 * ponytail: the /corrections page (screen 12) is meant to own this; import it from there once it exists.
 */
export function normalizeRef(raw: string): string {
  const compact = raw.trim().toUpperCase().replace(/[\s#]/g, "");
  const match = /^([A-Z][A-Z0-9]*?)-?(G\d{3}|\d{4})$/.exec(compact);
  return match ? `#${match[1]}-${match[2]}` : raw.trim();
}

/** "ahmed@gmail.com" → "a***@gmail.com"; a one-character local part shows only "@domain". */
export function maskEmail(email: string): string {
  const clean = email.trim();
  const at = clean.lastIndexOf("@");
  const local = clean.slice(0, at);
  const domain = clean.slice(at + 1);
  return local.length <= 1 ? `@${domain}` : `${local[0]}***@${domain}`;
}

/** A topic from the address bar or the form, only if it is one of ours. */
export const topicFrom = (value: string | null | undefined, topics: readonly Topic[]) =>
  topics.find((topic) => topic.value === value) ?? null;

export const showsRef = (topic: Topic | null) => !!topic && "showsRef" in topic && topic.showsRef === true;

/** The reply promise may never sound faster than one working day. Returns the offending word, or null. */
export function replyPromiseProblem(text: string): string | null {
  return ["minute", "hour", "instant", "24/7"].find((word) => text.toLowerCase().includes(word)) ?? null;
}

export type Fields = { topic: string; email: string; message: string; ref: string; website: string };
export type FieldErrors = { topic?: true; email?: true; message?: "short" | "long"; ref?: true };

/** Every check, in field order. `ref` only counts while the topic shows it; otherwise it is dropped. */
export function validate(fields: Fields, support: Pick<SupportConfig, "topics" | "message">) {
  const topic = topicFrom(fields.topic, support.topics);
  const email = oneLine(fields.email).trim();
  const chars = countChars(fields.message.trim());
  const ref = showsRef(topic) && fields.ref.trim() ? normalizeRef(oneLine(fields.ref)) : null;
  const errors: FieldErrors = {};
  if (!topic) errors.topic = true;
  if (!isEmail(email)) errors.email = true;
  if (chars < support.message.min) errors.message = "short";
  else if (countChars(fields.message) > support.message.max) errors.message = "long";
  if (ref !== null && !isRef(ref)) errors.ref = true;
  return { errors, clean: { topic, email, message: fields.message.trim(), ref } };
}

export const hasErrors = (errors: FieldErrors) => Object.keys(errors).length > 0;

/** The live region speaks only when the count crosses one of these lines. */
type Band = "ok" | "near" | "at" | "over";

/** 100 characters left counts as near. */
const NEAR = 100;

export const bandOf = (count: number, max: number): Band =>
  count > max ? "over" : count === max ? "at" : max - count <= NEAR ? "near" : "ok";

/** What the live region says when the count crosses a line, or null to stay quiet. */
export function crossing(before: number, after: number, max: number, noun = "message"): string | null {
  const from = bandOf(before, max);
  const to = bandOf(after, max);
  if (from === to) return null;
  if (to === "over") return `Over ${max} characters. Shorten your ${noun} to send it.`;
  if (from === "over") return `Back under ${max} characters.`;
  if (to === "at") return `You've reached ${max} characters.`;
  if (to === "near" && from === "ok") return `${max - after} characters left.`;
  return null;
}

// ---------- Server: one send ----------

export type ContactResult =
  | { status: "idle" }
  | { status: "invalid"; errors: FieldErrors }
  | { status: "limited" }
  | { status: "failed" }
  | { status: "sent"; masked: string };

export type OutgoingEmail = { to: string; replyTo: string; subject: string; text: string };

/** Sliding one-hour windows, kept in memory. */
export function createLimiter() {
  const hits = new Map<string, number[]>();
  return {
    /** Records the attempt when it is allowed; false once `limit` attempts happened in the last hour. */
    allow(key: string, limit: number, now: number) {
      // Forget keys whose hour has passed, so made-up addresses can't pile up in memory.
      for (const [other, times] of hits) if (times.every((at) => now - at >= 3_600_000)) hits.delete(other);
      const recent = (hits.get(key) ?? []).filter((at) => now - at < 3_600_000);
      if (recent.length >= limit) return false;
      hits.set(key, [...recent, now]);
      return true;
    },
  };
}

type Deps = {
  support: SupportConfig;
  ip: string;
  now: number;
  appVersion: string;
  limiter: ReturnType<typeof createLimiter>;
  send: (email: OutgoingEmail) => Promise<void>;
  /** Counted in the spam metric. */
  onSpam?: () => void;
};

// ponytail: the send isn't cancelled, so a late one can still arrive; pass an AbortSignal once a real provider exists.
async function withTimeout<T>(work: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms)));
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** Validates again, applies the honeypot and the limits, and sends one plain-text email to support. */
export async function processContact(fields: Fields, deps: Deps): Promise<ContactResult> {
  const { support } = deps;
  // A filled honeypot is a bot: it is told the message went, and nothing is sent.
  if (fields.website.trim() !== "") {
    deps.onSpam?.();
    return { status: "sent", masked: maskEmail(oneLine(fields.email)) };
  }

  const { errors, clean } = validate(fields, support);
  if (hasErrors(errors) || !clean.topic) return { status: "invalid", errors };

  // The total caps a bot that rotates addresses; the email limit is only a soft check, since anyone can type any address.
  const { perIpPerHour, perEmailPerHour, totalPerHour } = support.rateLimit;
  const isAllowed =
    deps.limiter.allow("all", totalPerHour, deps.now) &&
    deps.limiter.allow(`ip:${deps.ip}`, perIpPerHour, deps.now) &&
    deps.limiter.allow(`email:${clean.email.toLowerCase()}`, perEmailPerHour, deps.now);
  if (!isAllowed) return { status: "limited" };

  const text = [
    `Topic: ${clean.topic.label}`,
    `Email: ${clean.email}`,
    clean.ref && `Reference: ${clean.ref}`,
    `Page: /contact`,
    `App version: ${deps.appVersion}`,
    "",
    clean.message,
  ]
    .filter((line): line is string => typeof line === "string")
    .join("\n");

  try {
    await withTimeout(
      deps.send({
        to: support.email,
        replyTo: clean.email,
        subject: `[Readyline] ${clean.topic.label}${clean.ref ? ` · ${clean.ref}` : ""}`,
        text,
      }),
      support.timeoutMs,
    );
  } catch {
    return { status: "failed" };
  }
  return { status: "sent", masked: maskEmail(clean.email) };
}
