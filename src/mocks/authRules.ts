// The email sign-in's pure rules (screen 8): rate limit, link status, answer merge. Import-free so node tests run them.

export type Answer = { correct: boolean; dontKnow: boolean; at: string };
export type Answers = Readonly<Record<string, Answer>>;
export type RateLimit = { max: number; windowMs: number };
export type LinkToken = { createdAt: number; usedAt: number | null };
export type TokenStatus = "ok" | "unknown" | "used" | "expired";

/** Emails compare trimmed and case-insensitive. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * One send, counted against every key (the email and the device). Allowed only when each key has fewer than
 * `limit.max` hits inside the window; a refused send is not counted. Returns the keys' pruned hits, plus this one if allowed.
 */
export function rateLimit(
  hitsByKey: Readonly<Record<string, readonly number[]>>,
  now: number,
  limit: RateLimit,
): { allowed: boolean; next: Record<string, number[]> } {
  const recent = Object.fromEntries(
    Object.entries(hitsByKey).map(([key, hits]) => [key, hits.filter((at) => now - at < limit.windowMs)]),
  );
  const allowed = Object.values(recent).every((hits) => hits.length < limit.max);
  if (!allowed) return { allowed, next: recent };
  return { allowed, next: Object.fromEntries(Object.entries(recent).map(([key, hits]) => [key, [...hits, now]])) };
}

export function tokenStatus(token: LinkToken | undefined, now: number, ttlMs: number): TokenStatus {
  if (!token) return "unknown";
  if (token.usedAt !== null) return "used";
  return now - token.createdAt >= ttlMs ? "expired" : "ok";
}

/** Per question, the newer answer wins; on a tie the first side (the account) is kept. */
export function mergeAnswers(kept: Answers, incoming: Answers): Record<string, Answer> {
  const merged: Record<string, Answer> = { ...kept };
  for (const [id, answer] of Object.entries(incoming)) {
    const current = merged[id];
    if (!current || Date.parse(answer.at) > Date.parse(current.at)) merged[id] = answer;
  }
  return merged;
}

type Owned<P> = { checks: Readonly<Record<string, Answers>>; plans: Readonly<Record<string, P>> };

/**
 * A guest's checks and plans (one per exam) into an account. Checks merge per question. A plan moves in when the
 * account has none for that exam; otherwise it waits in `pending` for the learner to replace or keep.
 */
export function mergeGuest<P>(account: Owned<P>, guest: Owned<P>) {
  const exams = new Set([...Object.keys(account.checks), ...Object.keys(guest.checks)]);
  const checks = Object.fromEntries(
    [...exams].map((exam) => [exam, mergeAnswers(account.checks[exam] ?? {}, guest.checks[exam] ?? {})]),
  );
  const incoming = Object.entries(guest.plans);
  const moved = incoming.filter(([exam]) => !Object.hasOwn(account.plans, exam));
  const pending = incoming.filter(([exam]) => Object.hasOwn(account.plans, exam));
  return {
    checks,
    plans: { ...account.plans, ...Object.fromEntries(moved) } as Record<string, P>,
    pending: Object.fromEntries(pending) as Record<string, P>,
  };
}
