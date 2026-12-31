// Mock email sign-in until the auth provider is chosen (screen 8): links, accounts, sessions, the guest migration.
import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { SESSION_COOKIE, SIGNED_IN_COOKIE } from "@/config/cookies";
import { forgetLatestSession, latestSession } from "@/data/checks/sessionStore";
import { examPages } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { ADDRESS_RATE_LIMIT, LINK_TTL_MS, maskEmail, RATE_LIMIT } from "@/lib/emailLink";
import { checkSummary, deleteGuestPlans, plansForGuest, sessionAnswers, type PlanRecord } from "./planStore";
import { mergeAnswers, mergeGuest, normalizeEmail, rateLimit, tokenStatus, type Answer, type Answers, type LinkToken } from "./authRules";

export interface AuthProvider {
  sendSignInLink(to: string, link: string): Promise<void>;
}

/** An address with this local part makes the dev provider fail, to show the offer's server-error state. */
const FAIL_SEND_LOCAL_PART = "fail-send";

/** Logs the link instead of emailing it. Never on a production build: a link in a log lets its reader sign in. */
export const devAuthProvider: AuthProvider = {
  async sendSignInLink(to, link) {
    if (process.env.NODE_ENV === "production") throw new Error("No email service is connected yet.");
    if (to.trim().split("@")[0] === FAIL_SEND_LOCAL_PART) throw new Error("Simulated email provider outage.");
    console.info(`[auth:dev] sign-in link for ${maskEmail(to)}: ${link}`);
  },
};

// ponytail: the dev provider is the only one; swap in the real provider here once it is chosen.
const authProvider: AuthProvider = devAuthProvider;

export { SESSION_COOKIE };
const SESSION_MAX_AGE_S = 30 * 24 * 60 * 60;

export type Intent = "save-plan" | "log-in";
export type PlanChoice = "replace" | "keep";
export type Account = {
  id: string;
  email: string;
  checks: Record<string, Record<string, Answer>>;
  plans: Record<string, PlanRecord>;
};
/** `planId`: the plan the learner asked to keep, if any. `next`: where they were going, already checked by nextPath(). */
type SignInToken = LinkToken & { email: string; guestId: string; planId: string | null; next: string | null; intent: Intent };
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

/** Both cookies of a new session. */
export const signInCookies = (sessionToken: string) => [
  sessionCookie(sessionToken),
  { ...sessionCookie("1"), name: SIGNED_IN_COOKIE, httpOnly: false },
];

function openSession(accountId: string, now: number) {
  const sessionToken = newToken();
  store.sessions.set(sessionToken, { accountId, createdAt: now });
  return sessionToken;
}

export const endSession = (sessionToken: string | undefined) => sessionToken !== undefined && store.sessions.delete(sessionToken);

/** Logs this account out on every device, and cancels a new email that is still waiting: someone else may have asked for it. */
export function endEverySession(accountId: string) {
  for (const [token, session] of store.sessions) if (session.accountId === accountId) store.sessions.delete(token);
  for (const [token, link] of emailTokens) if (link.accountId === accountId) emailTokens.delete(token);
}

function pruneTokens(now: number) {
  for (const [token, link] of store.tokens) if (tokenStatus(link, now, LINK_TTL_MS) !== "ok") store.tokens.delete(token);
}

export type SendResult = { ok: true; link: string } | { ok: false; error: "rate_limited" | "send_failed" };

const hitsFor = (keys: string[]) => Object.fromEntries(keys.map((key) => [key, store.hits.get(key) ?? []]));

/** This computer, or a request with no address: nothing to limit. */
const LOCAL_ADDRESS = /^(?:unknown|::1|(?:::ffff:)?127\..*)$/;
/** Hashed: the store never holds an address. */
const addressKeys = (ip: string) => (LOCAL_ADDRESS.test(ip) ? [] : [`ip:${createHash("sha256").update(ip).digest("base64url")}`]);

/** Counts one send against the email, the device and the network address; false when any of them is over its limit. */
function countSend(email: string, guestId: string, ip: string, now: number) {
  const limits = [
    rateLimit(hitsFor([`email:${email}`, `guest:${guestId}`]), now, RATE_LIMIT),
    rateLimit(hitsFor(addressKeys(ip)), now, ADDRESS_RATE_LIMIT),
  ];
  if (!limits.every(({ allowed }) => allowed)) return false;
  for (const { next } of limits) for (const [key, hits] of Object.entries(next)) store.hits.set(key, hits);
  return true;
}

export type LinkRequest = { email: string; guestId: string; planId: string | null; next: string | null; intent: Intent; origin: string; ip: string };

/** Counts the send, then mails a single-use link to `<origin>/auth/callback`. A new email and a known one get the same answer. */
export async function requestSignInLink(input: LinkRequest, now = Date.now()): Promise<SendResult> {
  const { guestId, planId, next, intent } = input;
  const email = normalizeEmail(input.email);
  if (!countSend(email, guestId, input.ip, now)) return { ok: false, error: "rate_limited" };

  pruneTokens(now);
  const token = newToken();
  store.tokens.set(token, { email, guestId, planId, next, intent, createdAt: now, usedAt: null });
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
  const latest = sessionAnswers(exam, latestSession(guestId, exam.slug));
  return [...fromPlans, latest].reduce<Answers>(mergeAnswers, {});
}

/** One plan per exam (the newest, or the one in the link), and the answers per exam. */
function guestData(guestId: string, planId: string | null) {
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

const accountById = (id: string) => [...store.accounts.values()].find((account) => account.id === id) ?? null;

/** Drops what moved into the account. An unfinished check stays: its answers moved, and the learner can still finish it. */
function forgetGuest(guestId: string) {
  deleteGuestPlans(guestId);
  for (const exam of examPages) if (checkSummary(exam, latestSession(guestId, exam.slug))) forgetLatestSession(guestId, exam.slug);
}

/** `record` as the account's newest plan: the last key is the exam the menu opens on. */
const withPlan = (plans: Account["plans"], record: PlanRecord): Account["plans"] => ({
  ...Object.fromEntries(Object.entries(plans).filter(([exam]) => exam !== record.exam)),
  [record.exam]: record,
});

export function saveAccountPlan(accountId: string, record: PlanRecord) {
  const account = accountById(accountId);
  if (!account) return false;
  store.accounts.set(account.email, { ...account, plans: withPlan(account.plans, record) });
  return true;
}

/** The link behind a token while it still works, without spending it. Null when it is unknown, used or expired. */
export function openSignInLink(token: string, now = Date.now()) {
  const link = store.tokens.get(token);
  return link && tokenStatus(link, now, LINK_TTL_MS) === "ok" ? link : null;
}

/** What moved from the device into the account with this login. */
export type Moved = "check-and-plan" | "check" | null;
export type Redeemed = { sessionToken: string; guestId: string; pendingExam: string | null; next: string | null; hasPlan: boolean; moved: Moved; checkExam: string | null };

/**
 * Checks the link, finds or creates the account, moves the guest in, opens a session and spends the link.
 * Null when the link is unknown, used or expired. `pendingExam`: an exam whose saved plan the learner must replace or keep.
 */
export function redeemSignInLink(token: string, now = Date.now()): Redeemed | null {
  const link = openSignInLink(token, now);
  if (!link) return null;

  const account = store.accounts.get(link.email) ?? { id: randomUUID(), email: link.email, checks: {}, plans: {} };
  const guest = guestData(link.guestId, link.planId);
  const merged = mergeGuest(account, guest);
  store.accounts.set(link.email, { ...account, checks: merged.checks, plans: merged.plans });
  const pendingExams = Object.keys(merged.pending);
  // ponytail: a second sign-in before the choice replaces the earlier pending choice; one per account is enough for now.
  if (pendingExams.length > 0) store.pending.set(account.id, { guestId: link.guestId, plans: merged.pending });
  else forgetGuest(link.guestId);

  store.tokens.set(token, { ...link, usedAt: now });
  const checkExam = Object.keys(guest.checks).at(-1) ?? null;
  return {
    sessionToken: openSession(account.id, now),
    guestId: link.guestId,
    pendingExam: pendingExams[0] ?? null,
    next: link.next,
    hasPlan: Object.keys(merged.plans).length > 0,
    moved: Object.keys(guest.plans).length > 0 ? "check-and-plan" : checkExam ? "check" : null,
    checkExam,
  };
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
export function resolvePlanChoice(accountId: string, exam: string | null, choice: PlanChoice): { nextExam: string | null; guestId: string } | null {
  const pending = store.pending.get(accountId);
  const account = accountById(accountId);
  const target = exam ?? (pending ? Object.keys(pending.plans)[0] : undefined);
  if (!pending || !account || !target || !Object.hasOwn(pending.plans, target)) return null;

  if (choice === "replace") store.accounts.set(account.email, { ...account, plans: withPlan(account.plans, pending.plans[target]) });
  const rest = Object.fromEntries(Object.entries(pending.plans).filter(([slug]) => slug !== target));
  const nextExam = Object.keys(rest)[0] ?? null;
  if (nextExam) {
    store.pending.set(accountId, { ...pending, plans: rest });
  } else {
    store.pending.delete(accountId);
    forgetGuest(pending.guestId);
  }
  return { nextExam, guestId: pending.guestId };
}

// ---------- A new email address (screen 23)

type EmailToken = LinkToken & { accountId: string; email: string };
const emailHolder = globalThis as typeof globalThis & { __rlEmailLinks?: Map<string, EmailToken> };
const emailTokens = (emailHolder.__rlEmailLinks ??= new Map());

/**
 * Mails a single-use link to the new address, and the old one keeps working until that link is used. The answer never
 * says that an address already has an account: only whoever opens the link finds out. A second request replaces the first.
 */
export async function requestEmailChange(account: Pick<Account, "id">, input: { email: string; origin: string; ip: string }, now = Date.now()): Promise<SendResult> {
  const email = normalizeEmail(input.email);
  if (!countSend(email, account.id, input.ip, now)) return { ok: false, error: "rate_limited" };
  const token = newToken();
  const link = `${input.origin}/auth/new-email?token=${token}`;
  try {
    await authProvider.sendSignInLink(email, link);
  } catch (error) {
    console.error(`[auth] sending the new-address link to ${maskEmail(email)} failed:`, error);
    return { ok: false, error: "send_failed" };
  }
  for (const [old, { accountId }] of emailTokens) if (accountId === account.id) emailTokens.delete(old);
  emailTokens.set(token, { accountId: account.id, email, createdAt: now, usedAt: null });
  return { ok: true, link };
}

/** The new address behind a link that still works, and the account's current one, partly hidden. Or null. Doesn't use the link. */
export function openEmailLink(token: string, now = Date.now()): { email: string; current: string } | null {
  const link = emailTokens.get(token);
  const account = link && tokenStatus(link, now, LINK_TTL_MS) === "ok" ? accountById(link.accountId) : null;
  return link && account ? { email: link.email, current: maskEmail(account.email) } : null;
}

/** The new address this account hasn't confirmed yet, if any. */
export const waitingEmail = (accountId: string, now = Date.now()) =>
  [...emailTokens.values()].find((link) => link.accountId === accountId && tokenStatus(link, now, LINK_TTL_MS) === "ok")?.email ?? null;

/** Uses the link, and logs the account out everywhere. "taken": the address has an account of its own by now, so nothing changed. */
export function changeEmail(token: string, now = Date.now()): "changed" | "taken" | "expired" {
  const link = emailTokens.get(token);
  const account = link && openEmailLink(token, now) ? accountById(link.accountId) : null;
  if (!link || !account) return "expired";
  const { email } = link;
  emailTokens.delete(token);
  if (store.accounts.has(email)) return "taken";
  store.accounts.delete(account.email);
  store.accounts.set(email, { ...account, email });
  endEverySession(account.id);
  // Sign-in links sent to the old address must not open a new, empty account there.
  for (const [old, sent] of store.tokens) if (sent.email === account.email) store.tokens.delete(old);
  return "changed";
}

/** The account with its answers and plans, its sessions, and every link still on its way. */
export function deleteAccount(accountId: string) {
  const account = accountById(accountId);
  if (!account) return;
  endEverySession(accountId);
  store.accounts.delete(account.email);
  store.pending.delete(accountId);
  for (const [token, { email }] of store.tokens) if (email === account.email) store.tokens.delete(token);
}

/** Development only (/dev/sign-in): a session for `email`, whose account starts as `seed`. */
export function signInForDev(email: string, seed: Pick<Account, "checks" | "plans">, now = Date.now()) {
  if (process.env.NODE_ENV === "production") throw new Error("Development only.");
  const account = store.accounts.get(email) ?? { id: randomUUID(), email, ...seed };
  store.accounts.set(email, account);
  return openSession(account.id, now);
}
