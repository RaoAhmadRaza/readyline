// Refund requests from the Account page (screen 23). In memory until Supabase: nobody is emailed and no money moves. Server only.
import "server-only";

type Request = { reason: string; at: number };
const holder = globalThis as typeof globalThis & { __rlRefunds?: Map<string, Request> };
const requests = (holder.__rlRefunds ??= new Map());

/** The sample learners share one receipt number, so the account is part of the key; each sample has requests of its own. */
const keyOf = (accountId: string, receipt: string, sample: string | null) => [accountId, receipt, sample ?? ""].join("|");

export const isRefundRequested = (accountId: string, receipt: string, sample: string | null) => requests.has(keyOf(accountId, receipt, sample));

/** Asking twice changes nothing. */
export function keepRefundRequest(accountId: string, receipt: string, sample: string | null, reason: string) {
  const key = keyOf(accountId, receipt, sample);
  if (!requests.has(key)) requests.set(key, { reason, at: Date.now() });
}

export function forgetRefundRequests(accountId: string) {
  for (const key of requests.keys()) if (key.startsWith(`${accountId}|`)) requests.delete(key);
}
