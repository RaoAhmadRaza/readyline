// Mock orders until a payment company is chosen: prices, one order for each learner, access and receipts. Server only.
import "server-only";
import { randomUUID } from "node:crypto";
import { accessUntil } from "@/components/checkout/logic";
import type { Company, Draft, Quote, Receipt } from "@/components/checkout/types";
import { isExamOpen } from "@/data/exams/open";
import { products } from "@/data/products";
import type { Account } from "@/mocks/auth";
import { SAMPLE_EMAIL } from "@/mocks/sampleMocks";
import { SAMPLE } from "@/mocks/mock-exam/bank";
import { dayFor, isSampleLearner, SAMPLE_LEARNER } from "@/mocks/mock-exam/history";
import { hasSample } from "@/mocks/mock-exam/store";
import { taxFor } from "./tax";

type Buyer = Pick<Account, "id" | "email" | "plans">;

/**
 * open: on the way to the payment page. confirming: the learner paid, and the payment company hasn't told us yet.
 * Only "paid" opens access. "failed": the payment company said that nothing was charged.
 */
export type OrderStatus = "open" | "confirming" | "paid" | "failed";

export type Order = {
  id: string;
  accountId: string;
  quote: Quote;
  company: Company | null;
  /** Bought on the sample learner's 4 January 2027, whatever the real date is. */
  isSample: boolean;
  status: OrderStatus;
  /** When the learner came back from paying. */
  sentAt: number | null;
  /** When the sample payment company tells us. */
  confirmsAt: number | null;
  paidAt: number | null;
  receipt: string | null;
};

// ponytail: in-memory and per server process, like the accounts; Supabase replaces it.
const holder = globalThis as typeof globalThis & { __rlOrders?: { orders: Map<string, Order>; receipts: number } };
const store = (holder.__rlOrders ??= { orders: new Map(), receipts: 1 }); // RL-2027-0001 is the sample learner's

const SAMPLE_RECEIPT = "RL-2027-0001";
const SAMPLE_COUNTRY = "AE";

// ---------- Prices

/** What these exams cost in this country, or null for an unknown country, or an exam that is unknown or not open. */
export function quoteFor(exams: readonly string[], country: string): Quote | null {
  const items = products.filter(({ slug }) => exams.includes(slug) && isExamOpen(slug)).map(({ slug, name, price }) => ({ slug, name, cents: Math.round(price * 100) }));
  if (items.length === 0 || items.length !== exams.length) return null;
  const cents = items.reduce((sum, item) => sum + item.cents, 0);
  const tax = taxFor(country, cents);
  return tax && { items, country, tax, totalCents: cents + tax.cents, currency: products[0].currency };
}

// ---------- Orders

const save = (order: Order) => {
  store.orders.set(order.id, order);
  return order;
};

/** The payment company's message, once it is due. Every reader goes through here. */
function settled(order: Order): Order {
  if (order.status !== "confirming" || order.confirmsAt === null || Date.now() < order.confirmsAt) return order;
  const year = order.isSample ? "2027" : new Date(order.confirmsAt).getUTCFullYear();
  const receipt = order.isSample ? SAMPLE_RECEIPT : `RL-${year}-${String(++store.receipts).padStart(4, "0")}`;
  return save({ ...order, status: "paid", paidAt: order.confirmsAt, receipt });
}

const ordersOf = (accountId: string) => [...store.orders.values()].filter((order) => order.accountId === accountId).map(settled);

/** The learner's own order, or null. */
export function getOrder(accountId: string, id: string): Order | null {
  const order = store.orders.get(id);
  return order?.accountId === accountId ? settled(order) : null;
}

/** The one order this learner hasn't finished. */
const unfinished = (accountId: string) => ordersOf(accountId).find(({ status }) => status !== "paid") ?? null;

/** What the learner filled in before they left for the payment page, for the same exams. */
export function draftFor(accountId: string, exams: readonly string[]): Draft | null {
  const order = unfinished(accountId);
  if (!order || order.status === "confirming" || !order.quote.items.some(({ slug }) => exams.includes(slug))) return null;
  return { country: order.quote.country, company: order.company, isTicked: true };
}

/** A payment that is still being confirmed: nothing else can be bought until then. */
export const confirmingOrder = (accountId: string) => ordersOf(accountId).find(({ status }) => status === "confirming") ?? null;

export type OrderInput = { exams: string[]; country: string; company: Company | null; totalCents: number; isSample: boolean };
export type Started = { order: Order } | { refused: "unknown" } | { refused: "owned" } | { refused: "confirming"; order: Order } | { refused: "total"; quote: Quote };

/** Opens the learner's order, or changes the one that is open, so there is never a second one to pay. */
export function startOrder(account: Buyer, { exams, country, company, totalCents, isSample }: OrderInput): Started {
  const confirming = confirmingOrder(account.id);
  if (confirming) return { refused: "confirming", order: confirming };
  const quote = quoteFor(exams, country);
  if (!quote) return { refused: "unknown" };
  if (!isSample && exams.some((exam) => boughtAccess(account, exam))) return { refused: "owned" };
  if (quote.totalCents !== totalCents) return { refused: "total", quote };
  // The sample purchase can be repeated, but there is only one of it.
  const again = unfinished(account.id) ?? (isSample ? ordersOf(account.id).find((order) => order.isSample) : undefined);
  const id = again?.id ?? randomUUID();
  return { order: save({ id, accountId: account.id, quote, company, isSample, status: "open", sentAt: null, confirmsAt: null, paidAt: null, receipt: null }) };
}

export type SampleOutcome = "paid" | "late" | "failed";
export const isSampleOutcome = (value: unknown): value is SampleOutcome => value === "paid" || value === "late" || value === "failed";
const CONFIRMS_AFTER_MS = { paid: 3_000, late: 45_000 };

/** What the sample payment page tells us. Development only: a learner must never be able to confirm their own payment. */
export function settleSample(accountId: string, id: string, outcome: SampleOutcome) {
  const order = hasSample() ? getOrder(accountId, id) : null;
  if (!order) return null;
  if (order.status !== "open") return order; // sent twice, or with the browser's Back
  if (outcome === "failed") return save({ ...order, status: "failed" });
  const now = Date.now();
  return save({ ...order, status: "confirming", sentAt: now, confirmsAt: now + CONFIRMS_AFTER_MS[outcome] });
}

// ---------- Access

/** The day it was paid, where the learner is. */
const paidOn = (account: Buyer, order: Order, exam: string) => (order.isSample ? SAMPLE_LEARNER.paidOn : dayFor(account, exam, order.paidAt!));

export type Access = { paidOn: string; until: string };

/** The latest paid access, also after it has ended. The sample learner has it from the start. */
export function lastAccess(account: Buyer, exam: string): Access | null {
  if (isSampleLearner(account, exam)) return { paidOn: SAMPLE_LEARNER.paidOn, until: accessUntil(SAMPLE_LEARNER.paidOn) };
  const days = ordersOf(account.id)
    .filter(({ status, isSample, quote }) => status === "paid" && !isSample && quote.items.some(({ slug }) => slug === exam))
    .map((order) => paidOn(account, order, exam))
    .toSorted();
  const last = days.at(-1);
  return last ? { paidOn: last, until: accessUntil(last) } : null;
}

/** Paid access that hasn't ended. */
export function boughtAccess(account: Buyer, exam: string): Access | null {
  const access = lastAccess(account, exam);
  return access && dayFor(account, exam) <= access.until ? access : null;
}

/** Each exam this learner can use now, with its last day. */
export const accessDates = (account: Buyer): Record<string, string> =>
  Object.fromEntries(
    products.flatMap(({ slug }) => {
      const access = boughtAccess(account, slug);
      return access ? [[slug, access.until]] : [];
    }),
  );

// ---------- Receipts

function receiptOf(account: Buyer, order: Order): Receipt {
  const { items, country, tax, totalCents, currency } = order.quote;
  return {
    id: order.receipt!,
    date: paidOn(account, order, items[0].slug),
    // Accounts hold no name yet, only the sample learner has one.
    buyer: { name: hasSample() && account.email === SAMPLE_EMAIL ? "Ahmed" : null, email: account.email, country, company: order.company },
    items: items.map((item) => ({ ...item, until: accessUntil(paidOn(account, order, item.slug)) })),
    tax,
    totalCents,
    currency,
  };
}

/** The sample learner's payment of 4 January 2027, made before this server started. */
function samplePurchase(account: Buyer): Order[] {
  if (!isSampleLearner(account, SAMPLE.exam)) return [];
  const quote = quoteFor([SAMPLE.exam], SAMPLE_COUNTRY)!;
  return [{ id: "sample", accountId: account.id, quote, company: null, isSample: true, status: "paid", sentAt: 0, confirmsAt: 0, paidAt: 0, receipt: SAMPLE_RECEIPT }];
}

/** Every receipt of this learner, newest first. The Account page (23) lists them. */
export function receiptsOf(account: Buyer): Receipt[] {
  const paid = ordersOf(account.id).filter(({ status }) => status === "paid");
  const sample = paid.some(({ isSample }) => isSample) ? [] : samplePurchase(account);
  return [...sample, ...paid].map((order) => receiptOf(account, order)).toSorted((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export const getReceipt = (account: Buyer, id: string) => receiptsOf(account).find((receipt) => receipt.id === id) ?? null;

/** The sample learner's receipt for ?sample=paid, also after they paid again with ?sample=new. */
export const sampleReceipt = (account: Buyer) => getReceipt(account, SAMPLE_RECEIPT);
