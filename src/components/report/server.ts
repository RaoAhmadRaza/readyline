// One report on the server: check everything again, then file it for a person to read.
// Nothing here, or anywhere after it, may write a correction, an update or a score (spec §5; tests/report.test.mjs checks).
import { countChars, isEmail, isRef, oneLine, type createLimiter } from "@/components/contact/rules";
import type { QuestionPublic } from "@/components/question/types";
import { DAY, MAX_TEXT, REASONS, reportKey, UNKNOWN_VERSION, type Reason, type ReportPayload } from "./logic";

/** What is stored: the payload, who to reply to, and where it is in the review. No guest id and no IP. */
export type ReportRow = ReportPayload & { status: "new"; accountId: string | null; receivedAt: string };

export type ReportStore = { has: (reportId: string) => boolean; add: (row: ReportRow) => void };

/** The limiter's and duplicate check's own keys. They stay in memory and never reach the stored report. */
type Deps = {
  /** Every question that carries this code (the exam page's question 1 is also in the check). */
  questionsByRef: (ref: string) => QuestionPublic[];
  hasTopic: (sectionSlug: string, topicId: string) => boolean;
  store: ReportStore;
  limiter: ReturnType<typeof createLimiter>;
  /** Last report per device or account and thing, for 24 hours. */
  recent: Map<string, number>;
  hashedIp: string;
  /** Hashed account or guest id. */
  hashedDevice: string;
  accountId: string | null;
  now: number;
  perIpPerHour: number;
  notify: (row: ReportRow) => void;
};

export type ProcessResult = { status: 200 | 201 | 400 | 404 | 409 | 429; error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9-]{1,80}$/;
const VERSION = /^[\w.-]{1,40}$/;
const CONTEXTS = ["q1", "check", "guide", "mock", "practice"];
const isText = (value: unknown): value is string => typeof value === "string";
const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T);

const bad = (error: string): ProcessResult => ({ status: 400, error });
/** Line breaks become spaces, so words don't run together and nothing can start a new header or log line. */
const flat = (text: string) => text.replace(/[\r\n]+/g, " ").trim();

/** Fields every report has. Returns the clean copy, or what is wrong. */
function readCommon(body: Record<string, unknown>) {
  const { reportId, version, reason, text, email, pageUrl, sentAt } = body;
  if (!isText(reportId) || !UUID.test(reportId)) return "Bad report id.";
  if (!isText(version) || !VERSION.test(version)) return "Bad version.";
  if (!isOneOf(Object.keys(REASONS) as Reason[], reason)) return "Unknown reason.";
  if (text !== undefined && (!isText(text) || countChars(text) > MAX_TEXT)) return "Bad text.";
  if (reason === "other" && !text?.trim()) return "Say what's wrong.";
  if (email !== undefined && (!isText(email) || !isEmail(oneLine(email)))) return "Bad email.";
  if (!isText(pageUrl) || !/^\/[^\s?#]{0,300}$/.test(pageUrl)) return "Bad page.";
  if (!isText(sentAt) || Number.isNaN(Date.parse(sentAt))) return "Bad time.";
  return {
    reportId: reportId.toLowerCase(),
    version,
    reason,
    ...(text?.trim() ? { text: flat(text) } : {}),
    ...(email ? { email: oneLine(email).trim() } : {}),
    pageUrl,
    sentAt: new Date(sentAt).toISOString(),
  };
}

const sameIds = (a: string[], b: string[]) => a.length === b.length && new Set(a).size === a.length && a.every((id) => b.includes(id));

/** The question fields, checked against the bank. */
function readQuestion(body: Record<string, unknown>, version: string, deps: Deps) {
  const { ref, optionOrder, chosenOptionId, context } = body;
  if (!isText(ref) || !isRef(ref)) return "Bad code.";
  const found = deps.questionsByRef(ref);
  if (found.length === 0) return null;
  // From /contact: a code and nothing else, because the learner isn't looking at the question.
  if (context === undefined && optionOrder === undefined) {
    const isKnown = version === UNKNOWN_VERSION || found.some((question) => isVersionOf(question, version));
    return isKnown ? { kind: "question" as const, ref } : "Unknown version.";
  }
  if (!isOneOf(CONTEXTS as QuestionContextName[], context)) return "Unknown context.";
  if (!Array.isArray(optionOrder) || !optionOrder.every(isText)) return "Bad options.";
  const match = found.find((question) => isVersionOf(question, version) && sameIds(optionOrder, question.options.map(({ id }) => id)));
  if (!match) return "Unknown version or options.";
  if (chosenOptionId !== undefined && chosenOptionId !== null && !(isText(chosenOptionId) && optionOrder.includes(chosenOptionId))) return "Bad choice.";
  return { kind: "question" as const, ref, optionOrder, chosenOptionId: chosenOptionId ?? null, context };
}
type QuestionContextName = NonNullable<ReportPayload["context"]>;

/** Versions count up from 1, so an older one in a delayed report is still real. */
const isVersionOf = (question: QuestionPublic, version: string) =>
  /^[1-9]\d{0,5}$/.test(version) && Number(version) <= Number(question.version);

function readGuide({ topicId, sectionSlug }: Record<string, unknown>, deps: Deps) {
  if (!isText(topicId) || !isText(sectionSlug) || !SLUG.test(topicId) || !SLUG.test(sectionSlug)) return "Bad topic.";
  return deps.hasTopic(sectionSlug, topicId) ? { kind: "guide" as const, ref: null, topicId, sectionSlug } : null;
}

export function processReport(input: unknown, deps: Deps): ProcessResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return bad("Send a JSON object.");
  const body = input as Record<string, unknown>;
  const common = readCommon(body);
  if (isText(common)) return bad(common);
  if (body.kind !== "question" && body.kind !== "guide") return bad("Unknown kind.");
  const about = body.kind === "guide" ? readGuide(body, deps) : readQuestion(body, common.version, deps);
  if (isText(about)) return bad(about);
  if (!about) return { status: 404, error: "Not found." };

  // A retry of a report we already have: say yes and store nothing.
  if (deps.store.has(common.reportId)) return { status: 200 };

  for (const [key, at] of deps.recent) if (deps.now - at >= DAY) deps.recent.delete(key);
  const recentKey = `${deps.hashedDevice}|${reportKey(about)}`;
  if (deps.recent.has(recentKey)) return { status: 409, error: "Already reported." };
  if (!deps.limiter.allow(`ip:${deps.hashedIp}`, deps.perIpPerHour, deps.now)) return { status: 429, error: "Too many reports." };

  const { email, ...rest } = common;
  const row: ReportRow = {
    ...rest,
    ...about,
    // A signed-in learner is reached through the account, so no copy of an email is kept.
    ...(email && !deps.accountId ? { email } : {}),
    status: "new",
    accountId: deps.accountId,
    receivedAt: new Date(deps.now).toISOString(),
  };
  deps.store.add(row);
  deps.recent.set(recentKey, deps.now);
  deps.notify(row);
  return { status: 201 };
}
