// Checkout's rules and wording. Pure, so tests load it.
import { numberWord } from "@/components/trustpages/logic";
import { PRICING } from "@/config/pricing";
import { PROCESSORS } from "@/config/processors";
import { QUESTION_BANK } from "@/config/questionBank";
import { REFUNDS } from "@/config/refunds";
import type { Company, Receipt } from "./types";

export const NOTICE = "Independent. Not affiliated with Salesforce. Exam fees are paid to Salesforce, not to us.";
export const ACCESS_LENGTH = `${PRICING.accessMonths} months`;

export const WHAT_YOU_GET = [
  "All practice questions",
  `${QUESTION_BANK.mocks} full mocks`,
  "Ready or not yet after each mock",
  ACCESS_LENGTH,
  ...(PRICING.renews ? [] : ["Ends by itself, never renews"]),
];

export const REFUND_LINE = `Full refund within ${REFUNDS.windowDays} days if you started fewer than ${numberWord(REFUNDS.mockLimit)} mocks.`;

/** The chosen payment company, or the gap that shows it isn't chosen. */
export const PAYMENT_COMPANY = PROCESSORS.find(({ role }) => role === "Payments and receipts")?.name ?? "[payment company]";

/** 2520 → "$25.20" */
export const money = (cents: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);

/** What one exam of a receipt cost, with its share of the tax. The shares add up to the total: the last exam takes the odd cents. */
export function paidFor({ items, totalCents }: Pick<Receipt, "items" | "totalCents">, slug: string) {
  const net = items.reduce((sum, { cents }) => sum + cents, 0);
  const shares = items.map(({ cents }) => Math.round((totalCents * cents) / net));
  const at = items.findIndex((item) => item.slug === slug);
  return at === items.length - 1 ? totalCents - shares.slice(0, -1).reduce((sum, share) => sum + share, 0) : shares[at];
}

/** "4 January 2028": always with its year. */
export const fullDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(iso));

/** The last day of access. The same day of the month, or the month's last day when it has no such day. */
export function accessUntil(paidOn: string, months: number = PRICING.accessMonths) {
  const [year, month, day] = paidOn.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

/** Checkout for these exams. The login link carries it, so it may hold only letters, digits, "=", "&" and "-". */
export function checkoutPath(exams: readonly string[], country?: string | null) {
  const query = [...exams.map((exam) => `exam=${exam}`), ...(country ? [`country=${country}`] : [])].join("&");
  return query ? `/checkout?${query}` : "/checkout";
}

export const NO_COMPANY: Company = { name: "", address: "", taxNumber: "" };
export const COMPANY_LIMITS = { name: 120, address: 300, taxNumber: 40 } as const satisfies Record<keyof Company, number>;

/** The company as it goes on the receipt. Null when nothing was filled in, "name" when only the name is missing. */
export function readCompany(filled: Company): Company | null | "name" {
  const company = { name: filled.name.trim(), address: filled.address.trim(), taxNumber: filled.taxNumber.trim() };
  if (company.name) return company;
  return company.address || company.taxNumber ? "name" : null;
}

/** "A", "A and B", "A, B and C" */
export const inWords = (names: readonly string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** After this long, the waiting page says that it takes longer than usual. */
export const SLOW_AFTER_MS = 30_000;
