// The report dialog's rules, shared by the browser and the server so they always agree. No DOM, storage or network here.
import { countChars, isEmail, isRef, normalizeRef } from "@/components/contact/rules";
import type { QuestionContext, QuestionPublic } from "@/components/question/types";

/** Everything the learner saw. It never holds the right answer. */
export type ReportTarget =
  | {
      kind: "question";
      ref: string;
      questionId: string;
      version: string;
      stemPlain: string;
      /** Option ids in the order on screen, so "C" means the same to us. */
      optionOrder: string[];
      chosenOptionId?: string;
      context: QuestionContext;
    }
  | { kind: "guide"; topicId: string; topicTitle: string; sectionSlug: string; sectionTitle: string; version: string }
  /** From /contact: the learner types the code. */
  | { kind: "manual" };

export const REASONS = {
  answer_wrong: "The marked answer is wrong",
  explanation: "An explanation is wrong or unclear",
  out_of_date: "It's out of date",
  confusing: "The question is confusing",
  typo_link: "Typo or broken link",
  other: "Something else",
} as const;
export type Reason = keyof typeof REASONS;

/** A guide topic has no marked answer, and it's a section that confuses, not a question. A running mock hasn't marked one yet. */
export function reasonsFor(kind: ReportTarget["kind"], context?: QuestionContext): { value: Reason; label: string }[] {
  const all = (Object.keys(REASONS) as Reason[]).map((value) => ({ value, label: REASONS[value] as string }));
  if (context === "mock") return all.filter(({ value }) => value !== "answer_wrong");
  if (kind !== "guide") return all;
  return all
    .filter(({ value }) => value !== "answer_wrong")
    .map((reason) => (reason.value === "confusing" ? { ...reason, label: "This section is confusing" } : reason));
}

export const MAX_TEXT = 1000;
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
/** Proposal, to confirm: reports one device may send in an hour. */
export const REPORTS_PER_HOUR = 10;

/** Exact copy, from the brief. */
export const MESSAGES = {
  reason: "Choose what's wrong.",
  text: "Tell us what's wrong.",
  long: "Shorten your report to send it.",
  email: "Enter an email we can reply to, or leave it empty.",
  ref: "We can't find that code. It looks like #B2C-0142.",
  limited: "You've sent several reports. We'll check those first.",
  already: "You've reported this one already. We're on it.",
  /** The server will never take it as it is: the question or topic changed after this page was opened. */
  outdated: "This page has changed since you opened it. Copy your text, reload the page, and send it again.",
  queued: "Couldn't send. Your report is kept; we'll send it when you're back online.",
} as const;

export type Values = { ref: string; reason: Reason | null; text: string; email: string };
export type Field = keyof Values;

/** The fields to fix, in the order they appear. Too long is separate: it blocks Send as soon as it happens. */
export function invalidFields(values: Values, { kind, isSignedIn }: { kind: ReportTarget["kind"]; isSignedIn: boolean }): Field[] {
  const isBad: Record<Field, boolean> = {
    ref: kind === "manual" && !isRef(normalizeRef(values.ref)),
    reason: values.reason === null,
    text: values.reason === "other" && values.text.trim() === "",
    email: !isSignedIn && values.email.trim() !== "" && !isEmail(values.email),
  };
  return (Object.keys(isBad) as Field[]).filter((field) => isBad[field]);
}

export const isTooLong = (text: string) => countChars(text) > MAX_TEXT;
/** A chosen reason alone doesn't count, so closing then asks nothing. */
export const hasTyped = ({ text, email }: Values) => text.trim() !== "" || email.trim() !== "";

export type ReportPayload = {
  /** The idempotency key: sending it twice stores one report. */
  reportId: string;
  kind: "question" | "guide";
  ref: string | null;
  topicId?: string;
  sectionSlug?: string;
  version: string;
  optionOrder?: string[];
  chosenOptionId?: string | null;
  context?: QuestionContext;
  reason: Reason;
  text?: string;
  email?: string;
  pageUrl: string;
  sentAt: string;
};

/** The version of a code typed on /contact when the lookup couldn't be reached. The server stores it as unknown. */
export const UNKNOWN_VERSION = "unknown";

/** What a card hands over when Report is pressed. */
export function questionTarget(question: QuestionPublic, selected: string[], context: QuestionContext): ReportTarget {
  return {
    kind: "question",
    ref: question.ref,
    questionId: question.id,
    version: question.version,
    stemPlain: firstLine(question.text),
    optionOrder: question.options.map(({ id }) => id),
    // One id is all the payload has room for, so "Choose N" questions send none.
    ...(question.mode === "single" && selected[0] ? { chosenOptionId: selected[0] } : {}),
    context,
  };
}

/** The question's first line without `code` marks. */
export const firstLine = (text: string) => text.split("\n")[0].replaceAll("`", "").trim();

type Extra = { reportId: string; now: Date; pathname: string; isSignedIn: boolean; manualVersion?: string };

export function buildPayload(target: ReportTarget, values: Values, extra: Extra): ReportPayload {
  const text = values.text.trim();
  const email = values.email.trim();
  const about = {
    question: (t: Extract<ReportTarget, { kind: "question" }>) => ({
      kind: "question" as const,
      ref: t.ref,
      version: t.version,
      optionOrder: t.optionOrder,
      chosenOptionId: t.chosenOptionId ?? null,
      context: t.context,
    }),
    guide: (t: Extract<ReportTarget, { kind: "guide" }>) => ({
      kind: "guide" as const,
      ref: null,
      topicId: t.topicId,
      sectionSlug: t.sectionSlug,
      version: t.version,
    }),
    manual: () => ({ kind: "question" as const, ref: normalizeRef(values.ref), version: extra.manualVersion ?? UNKNOWN_VERSION }),
  };
  const subject = target.kind === "question" ? about.question(target) : target.kind === "guide" ? about.guide(target) : about.manual();
  return {
    reportId: extra.reportId,
    ...subject,
    reason: values.reason!,
    ...(text ? { text } : {}),
    ...(email && !extra.isSignedIn ? { email } : {}),
    pageUrl: extra.pathname.split(/[?#]/)[0],
    sentAt: extra.now.toISOString(),
  };
}

/** What "the same thing" is for the 24-hour check: a question's code, or a guide topic. */
export const reportKey = ({ ref, sectionSlug, topicId }: Pick<ReportPayload, "ref" | "sectionSlug" | "topicId">) =>
  ref ?? `guide:${sectionSlug}/${topicId}`;

// ---------- What this device remembers

export type Reported = Record<string, number>;
const KEEP_REPORTED = 30 * DAY;

export const reportedRecently = (reported: Reported, now: number): Reported =>
  Object.fromEntries(Object.entries(reported).filter(([, at]) => now - at < DAY));
export const addReported = (reported: Reported, key: string, now: number): Reported => ({
  ...Object.fromEntries(Object.entries(reported).filter(([, at]) => now - at < KEEP_REPORTED)),
  [key]: now,
});

// ---------- The offline queue

/** `refused`: the server will never take it (say, a code that doesn't exist). Kept on the device, not retried. */
export type QueueItem = { payload: ReportPayload; tries: number; nextAt: number; refused?: true };

const FIRST_RETRY = 5_000;
const LAST_RETRY = 5 * 60_000;
export const retryDelay = (tries: number) => Math.min(FIRST_RETRY * 2 ** Math.max(0, tries - 1), LAST_RETRY);

export type SendOutcome = "stored" | "duplicate" | "limited" | "notFound" | "refused" | "failed";

/** A queue entry after one attempt; null once the server has it. */
export function afterAttempt(item: QueueItem, outcome: SendOutcome, now: number): QueueItem | null {
  if (outcome === "stored" || outcome === "duplicate") return null;
  if (outcome === "notFound" || outcome === "refused") return { ...item, refused: true };
  const tries = item.tries + 1;
  return { ...item, tries, nextAt: now + retryDelay(tries) };
}

export const outcomeOf = (status: number): SendOutcome => {
  if (status === 200 || status === 201) return "stored";
  if (status === 409) return "duplicate";
  if (status === 429) return "limited";
  if (status === 404) return "notFound";
  return status === 400 || status === 413 || status === 415 ? "refused" : "failed";
};
