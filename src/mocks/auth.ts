// Mock email sign-in until the auth provider is chosen (screen 8): links, accounts, sessions, the guest migration.
import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { forgetLatestSession, latestSession } from "@/data/checks/sessionStore";
import { examPages } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { LINK_TTL_MS, maskEmail, RATE_LIMIT } from "@/lib/emailLink";
import { checkSummary, deleteGuestPlans, plansForGuest, type PlanRecord } from "./planStore";
import { mergeAnswers, mergeGuest, normalizeEmail, rateLimit, tokenStatus, type Answer, type Answers, type LinkToken } from "./authRules";

export interface AuthProvider {
  sendSignInLink(to: string, link: string): Promise<void>;
}

/** An address with this local part makes the dev provider fail, to show the offer's server-error state. */
const FAIL_SEND_LOCAL_PART = "fail-send";

/** Logs the link instead of emailing it. */
export const devAuthProvider: AuthProvider = {
  async sendSignInLink(to, link) {
    if (to.trim().split("@")[0] === FAIL_SEND_LOCAL_PART) throw new Error("Simulated email provider outage.");
    console.info(`[auth:dev] sign-in link for ${maskEmail(to)}: ${link}`);
  },
};

// ponytail: the dev provider is the only one; swap in the real provider here once it is chosen.
const authProvider: AuthProvider = devAuthProvider;

export const SESSION_COOKIE = "rl_session";
const SESSION_MAX_AGE_S = 30 * 24 * 60 * 60;

export type Intent = "save-plan";
export type PlanChoice = "replace" | "keep";
export type Account = {
  id: string;
  email: string;
  checks: Record<string, Record<string, Answer>>;
  plans: Record<string, PlanRecord>;
};
type SignInToken = LinkToken & { email: string; guestId: string; planId: string; exam: string; intent: Intent };
/** A guest's plans waiting on "Replace it" or "Keep my saved plan", by exam. */
type Pending = { guestId: string; plans: Record<string, PlanRecord> };
type Session = { accountId: string; createdAt: number };
type Stores = {
  tokens: Map<string, SignInToken>;
  hits: Map<string, number[]>;
  accounts: Map<string, Account>;
  sessions: Map<string, Session>;
  pending: Map<string, Pending>;
};

// ponytail: in-memory and per server process (kept across dev reloads on globalThis); the auth provider and Supabase replace it.
const holder = globalThis as typeof globalThis & { __rlAuth?: Stores };
const store = (holder.__rlAuth ??= {
  tokens: new Map(),
  hits: new Map(),
  accounts: new Map(),
  sessions: new Map(),
  pending: new Map(),
});

const newToken = () => randomBytes(32).toString("base64url");

export const sessionCookie = (value: string) => ({
  name: SESSION_COOKIE,
  value,
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_S,
});

function pruneTokens(now: number) {
  for (const [token, link] of store.tokens) if (tokenStatus(link, now, LINK_TTL_MS) !== "ok") store.tokens.delete(token);
}

export type SendResult = { ok: true; link: string } | { ok: false; error: "rate_limited" | "send_failed" };

/** Counts the send against the email and the device, then mails a single-use link to `<origin>/auth/callback`. */
export async function requestSignInLink(
  input: { email: string; guestId: string; plan: PlanRecord; intent: Intent; origin: string },
  now = Date.now(),
): Promise<SendResult> {
  const email = normalizeEmail(input.email);
  const keys = [`email:${email}`, `guest:${input.guestId}`];
  const { allowed, next } = rateLimit(Object.fromEntries(keys.map((key) => [key, store.hits.get(key) ?? []])), now, RATE_LIMIT);
  for (const [key, hits] of Object.entries(next)) store.hits.set(key, hits);
  if (!allowed) return { ok: false, error: "rate_limited" };

  pruneTokens(now);
  const token = newToken();
  const { guestId, plan, intent } = input;
  store.tokens.set(token, { email, guestId, planId: plan.plan.id, exam: plan.exam, intent, createdAt: now, usedAt: null });
  const link = `${input.origin}/auth/callback?token=${token}`;
  try {
    await authProvider.sendSignInLink(email, link);
  } catch (error) {
    store.tokens.delete(token);
    console.error(`[auth] sending the sign-in link to ${maskEmail(email)} failed:`, error);
    return { ok: false, error: "send_failed" };
  }
  return { ok: true, link };
}

/** Every answer this guest gave for one exam: the checks behind their plans, then the server's latest check. */
function guestAnswers(exam: ExamPageData, guestId: string, records: PlanRecord[]): Answers {
  const fromPlans = records.filter((record) => record.exam === exam.slug).map((record) => record.check?.answers ?? {});
  const latest = checkSummary(exam, latestSession(guestId, exam.slug))?.answers ?? {};
  return [...fromPlans, latest].reduce<Answers>(mergeAnswers, {});
}

/** One plan per exam (the newest, or the one in the link), and the answers per exam. */
function guestData(guestId: string, planId: string) {
  const records = plansForGuest(guestId);
  const linked = records.filter((record) => record.plan.id === planId);
  const plans = Object.fromEntries([...records.filter((record) => record.plan.id !== planId), ...linked].map((record) => [record.exam, record]));
  const checks = Object.fromEntries(
    examPages
      .map((exam) => [exam.slug, guestAnswers(exam, guestId, records)] as const)
      .filter(([, answers]) => Object.keys(answers).length > 0),
  );
  return { checks, plans };
}

function forgetGuest(guestId: string) {
  deleteGuestPlans(guestId);
  for (const exam of examPages) forgetLatestSession(guestId, exam.slug);
}

const accountById = (id: string) => [...store.accounts.values()].find((account) => account.id === id) ?? null;

/**
 * Checks the link, finds or creates the account, moves the guest in, opens a session and spends the link.
 * Null when the link is unknown, used or expired. `pendingExam`: an exam whose saved plan the learner must replace or keep.
 */
export function redeemSignInLink(token: string, now = Date.now()): { sessionToken: string; pendingExam: string | null } | null {
  const link = store.tokens.get(token);
  if (!link || tokenStatus(link, now, LINK_TTL_MS) !== "ok") return null;

  const account = store.accounts.get(link.email) ?? { id: randomUUID(), email: link.email, checks: {}, plans: {} };
  const merged = mergeGuest(account, guestData(link.guestId, link.planId));
  store.accounts.set(link.email, { ...account, checks: merged.checks, plans: merged.plans });
  const pendingExams = Object.keys(merged.pending);
  // ponytail: a second sign-in before the choice replaces the earlier pending choice; one per account is enough for now.
  if (pendingExams.length > 0) store.pending.set(account.id, { guestId: link.guestId, plans: merged.pending });
  else forgetGuest(link.guestId);

  const sessionToken = newToken();
  store.sessions.set(sessionToken, { accountId: account.id, createdAt: now });
  store.tokens.set(token, { ...link, usedAt: now });
  return { sessionToken, pendingExam: pendingExams[0] ?? null };
}

export function accountForSession(token: string | undefined): Account | null {
  const session = token ? store.sessions.get(token) : undefined;
  if (!token || !session) return null;
  if (Date.now() - session.createdAt >= SESSION_MAX_AGE_S * 1000) {
    store.sessions.delete(token);
    return null;
  }
  return accountById(session.accountId);
}

/**
 * Applies "Replace it" or "Keep my saved plan" for one exam (the first waiting one when `exam` is null), clearing the
 * guest copies once nothing waits. Null when nothing waits for that exam; else the next exam still waiting, if any.
 */
export function resolvePlanChoice(accountId: string, exam: string | null, choice: PlanChoice): { nextExam: string | null } | null {
  const pending = store.pending.get(accountId);
  const account = accountById(accountId);
  const target = exam ?? (pending ? Object.keys(pending.plans)[0] : undefined);
  if (!pending || !account || !target || !Object.hasOwn(pending.plans, target)) return null;

  if (choice === "replace") store.accounts.set(account.email, { ...account, plans: { ...account.plans, [target]: pending.plans[target] } });
  const rest = Object.fromEntries(Object.entries(pending.plans).filter(([slug]) => slug !== target));
  const nextExam = Object.keys(rest)[0] ?? null;
  if (nextExam) {
    store.pending.set(accountId, { ...pending, plans: rest });
  } else {
    store.pending.delete(accountId);
    forgetGuest(pending.guestId);
  }
  return { nextExam };
}
