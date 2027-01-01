// Refund requests from the Account page (screen 23). In memory until Supabase: nobody is emailed and no money moves. Server only.
import "server-only";

/** `email`: filled in only when the account is deleted, so the request can still be answered. */
type Request = { reason: string; at: number; email?: string };
const holder = globalThis as typeof globalThis & { __rlRefunds?: Map<string, Request> };
const requests = (holder.__rlRefunds ??= new Map());

/** The sample learners share one receipt number, so the account is part of the key; each sample has requests of its own. */
const keyOf = (accountId: string, receipt: string, product: string, sample: string | null) => [accountId, receipt, product, sample ?? ""].join("|");

export const isRefundRequested = (accountId: string, receipt: string, product: string, sample: string | null) => requests.has(keyOf(accountId, receipt, product, sample));

/** Asking twice changes nothing. */
export function keepRefundRequest(accountId: string, receipt: string, product: string, sample: string | null, reason: string) {
  const key = keyOf(accountId, receipt, product, sample);
  if (!requests.has(key)) requests.set(key, { reason, at: Date.now() });
}

/** The account is being deleted, and its requests still wait for an answer. */
export function keepRefundContact({ id, email }: { id: string; email: string }) {
  for (const [key, request] of requests) if (key.startsWith(`${id}|`)) requests.set(key, { ...request, email });
}
