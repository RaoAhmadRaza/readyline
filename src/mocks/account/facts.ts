// What the Account page (screen 23) knows about a learner, the samples that open each of its states, and deleting it all. Server only.
import "server-only";
import { refundView } from "@/components/account/logic";
import type { AccountFacts, RefundFacts } from "@/components/account/types";
import { paidFor } from "@/components/checkout/logic";
import { isExamOpen } from "@/data/exams/open";
import { examPages } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { products } from "@/data/products";
import { deleteAccount, waitingEmail, type Account } from "@/mocks/auth";
import { lastAccess, receiptsOf } from "@/mocks/checkout/orders";
import { forgetOutcomes } from "@/mocks/exam-day/answers";
import { SAMPLE } from "@/mocks/mock-exam/bank";
import { dayFor, isSampleLearner, mockHistory, SAMPLE_LEARNER } from "@/mocks/mock-exam/history";
import { attemptsOf, forgetAttempts, hasSample } from "@/mocks/mock-exam/store";
import { forgetProgress } from "@/mocks/my-plan/progress";
import { forgetPractice } from "@/mocks/practice/store";
import { forgetReviews } from "@/mocks/reviews/store";
import { forgetChangedPlans, savedPlan, type PlanSample } from "./plan";
import { isRefundRequested, keepRefundContact, keepRefundRequest } from "./refunds";
import { forgetSettings, settingsOf } from "./settings";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

// ---- One sample for each state: /account?sample=<name>, on a development server only ----

type Sample = Partial<Omit<PlanSample, "name">> & { isFree?: true; newEmail?: string; isRequested?: true; fails?: true };
const SAMPLES: Record<string, Sample> = {
  free: { isFree: true, mocksStarted: 0 },
  ended: { today: "2028-01-05", mocksStarted: 3 },
  "two-mocks": { today: "2027-01-16", mocksStarted: 2 },
  late: { today: "2027-01-19" },
  requested: { isRequested: true },
  "new-email": { newEmail: "ahmed.new@example.com" },
  "no-date": { plan: "no-date" },
  "no-plan": { plan: "none", mocksStarted: 0 },
  fails: { fails: true },
  // My plan (22) shows these.
  missed: { today: "2027-01-09", mocksStarted: 0, plan: "first", missed: ["2027-01-07"] },
  tight: { plan: "tight" },
  "last-days": { today: "2027-01-22", mocksStarted: 3 },
  "exam-day": { today: SAMPLE_LEARNER.examDate, mocksStarted: 3 },
  passed: { today: "2027-01-25", mocksStarted: 3 },
};
export const ACCOUNT_SAMPLES = Object.keys(SAMPLES);

const FIRST_DAY = { today: SAMPLE_LEARNER.today, mocksStarted: 1 };

/** The sample that was asked for, or null for the learner's own data. */
export const accountSample = (exam: string, asked: unknown) =>
  hasSample() && exam === SAMPLE.exam && typeof asked === "string" && Object.hasOwn(SAMPLES, asked) ? asked : null;

export function planSample(sample: string | null): PlanSample | null {
  if (!sample) return null;
  const { today, mocksStarted, plan, missed } = { ...FIRST_DAY, ...SAMPLES[sample] };
  return { name: sample, today, mocksStarted, plan, missed };
}

/** Whether the sample shows a free account. */
export const isFreeSample = (sample: string | null) => sample !== null && SAMPLES[sample].isFree === true;

const holder = globalThis as typeof globalThis & { __rlAccountFailed?: Set<string> };
const failedOnce = (holder.__rlAccountFailed ??= new Set());

/** The sample "fails": the first save of each learner doesn't work, the next one does. */
export function failsNow(account: Learner, sample: string | null) {
  if (!sample || !SAMPLES[sample].fails || failedOnce.has(account.id)) return false;
  failedOnce.add(account.id);
  return true;
}

// ---- What the page shows ----

/** Mocks started since this purchase. Ones from an earlier year of access don't count against it. */
function mocksSince(account: Learner, exam: ExamPageData, paidOn: string) {
  if (isSampleLearner(account, exam.slug)) return mockHistory(account, exam).started;
  return attemptsOf(account.id).filter((attempt) => attempt.exam === exam.slug && dayFor(account, exam.slug, attempt.startedAt) >= paidOn).length;
}

export function accountFacts(account: Learner, exam: ExamPageData, sample: string | null): AccountFacts {
  const chosen = sample ? SAMPLES[sample] : null;
  const { today, mocksStarted, record } = savedPlan(account, exam, planSample(sample));
  const access = chosen?.isFree ? [] : examPages.flatMap(({ slug, shortName }) => {
    const last = lastAccess(account, slug);
    return last ? [{ slug, exam: shortName, until: last.until }] : [];
  });
  const receipts = chosen?.isFree ? [] : receiptsOf(account);
  const isActive = (slug: string) => access.some((one) => one.slug === slug && one.until >= today);
  const refunds = receipts.flatMap((receipt) =>
    receipt.items.flatMap(({ slug }): RefundFacts[] => {
      const page = examPages.find((one) => one.slug === slug);
      if (!page || !isActive(slug)) return [];
      return [
        {
          receipt: receipt.id,
          exam: { slug, name: page.shortName },
          cents: paidFor(receipt, slug),
          currency: receipt.currency,
          paidOn: receipt.date,
          mocksStarted: sample ? mocksStarted : mocksSince(account, page, receipt.date),
          isRequested: chosen?.isRequested === true || isRefundRequested(account.id, receipt.id, slug, sample),
        },
      ];
    }),
  );
  return {
    email: account.email,
    newEmail: waitingEmail(account.id) ?? chosen?.newEmail ?? null,
    exam: { slug: exam.slug, name: exam.shortName },
    today,
    plan: record && {
      examDate: record.inputs.noDate ? null : record.inputs.examDate,
      workingTowards: record.plan.isTarget ? record.plan.examDate : null,
      minutes: record.inputs.minutes,
      timeZone: record.inputs.timeZone,
    },
    settings: settingsOf(account.id),
    access: access.map(({ exam: name, until }) => ({ exam: name, until })),
    receipts: receipts.map(({ id, date, totalCents, currency }) => ({ id, date, totalCents, currency })),
    hasMoreExams: products.some(({ slug }) => isExamOpen(slug) && !isActive(slug)),
    refunds,
    sample,
  };
}

// ---- Asking for a refund, and deleting the account ----

/** Checks the rule again: a second mock may have started since the page opened. */
export function requestRefund(account: Learner, exam: ExamPageData, sample: string | null, { receipt, product }: { receipt: string; product: string }, reason: string): "requested" | "closed" | "unknown" {
  const { refunds, today } = accountFacts(account, exam, sample);
  const refund = refunds.find((one) => one.receipt === receipt && one.exam.slug === product);
  if (!refund) return "unknown";
  const { state } = refundView(refund, today);
  if (state === "open") keepRefundRequest(account.id, receipt, product, sample, reason);
  return state === "closed" ? "closed" : "requested";
}

/**
 * Answers, plan, results, practice and settings go with the login. A refund request that is waiting stays, with the address
 * to answer. Orders stay behind without an account that could open them: what the law makes us keep, and for how long, is
 * still to be written on the privacy page.
 */
export function deleteEverything(account: Pick<Account, "id" | "email">) {
  keepRefundContact(account);
  for (const forget of [forgetAttempts, forgetOutcomes, forgetChangedPlans, forgetProgress, forgetPractice, forgetReviews, forgetSettings, deleteAccount]) forget(account.id);
}
