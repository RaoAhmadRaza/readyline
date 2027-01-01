// The Account page's rules and words (screen 23). Pure, so tests load it.
import { fullDate, money, REFUND_LINE } from "@/components/checkout/logic";
import { daysBetween, WEEKDAYS, type MinutesByDay } from "@/components/plan/logic";
import { REFUNDS } from "@/config/refunds";
import { addDays } from "@/lib/planBuilder";
import type { ExtraTime } from "@/mocks/mock-exam/logic";
import type { AccountFacts, AccountView, RefundFacts, RefundView } from "./types";

export { REFUND_LINE };
export const REASON_LIMIT = 1000;
export const REQUEST_SENT = "Request sent.";
export const REPLY = `We reply within ${REFUNDS.replyTime}.`;

export const EXTRA_TIMES = [0, 25, 50] as const satisfies readonly ExtraTime[];
export const isExtraTime = (value: unknown): value is ExtraTime => EXTRA_TIMES.some((time) => time === value);

const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(iso));
/** "Sunday 24 January 2027" */
export const longDate = (iso: string) => format(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(",", "");
/** "18 January", with its year when that isn't this one. */
const dayAndMonth = (iso: string, today: string) => (iso.slice(0, 4) === today.slice(0, 4) ? format(iso, { day: "numeric", month: "long" }) : fullDate(iso));

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** "6 days a week" */
export const studyDays = (minutes: MinutesByDay) => `${count(WEEKDAYS.filter((day) => (minutes[day] ?? 0) > 0).length, "day")} a week`;

const boughtAgo = (days: number) => (days === 0 ? "Bought today." : days === 1 ? "Bought yesterday." : `Bought ${days} days ago.`);

/** The refund rule of src/config/refunds.ts for one purchase. The page, the dialog and the server all use this answer. */
export function refundView(refund: RefundFacts, today: string, isOnly = true): RefundView {
  const { receipt, exam, paidOn, mocksStarted, isRequested, cents, currency } = refund;
  const days = daysBetween(paidOn, today);
  const lastDay = dayAndMonth(addDays(paidOn, REFUNDS.windowDays), today);
  const base = {
    receipt,
    exam,
    facts: `${boughtAgo(days)} ${count(mocksStarted, "mock")} started.`,
    money: money(cents, currency),
    isNamed: !isOnly,
  };
  if (isRequested) return { ...base, state: "requested", line: REQUEST_SENT, note: REPLY, verdict: REQUEST_SENT };
  const why =
    mocksStarted >= REFUNDS.mockLimit
      ? `You started ${count(mocksStarted, "mock")}, so a refund isn't possible.`
      : days > REFUNDS.windowDays
        ? `The ${REFUNDS.windowDays} days ended on ${lastDay}, so a refund isn't possible.`
        : null;
  if (why) return { ...base, state: "closed", line: why, note: null, verdict: why };
  return { ...base, state: "open", line: `You can ask for a refund until ${lastDay}.`, note: null, verdict: "Yes, a refund is possible." };
}

/** The newest purchase of each exam always says where it stands. Older ones only while there is something to do or wait for. */
function refundViews(refunds: RefundFacts[], today: string) {
  const views = refunds.map((refund) => refundView(refund, today, refunds.length === 1));
  return views.filter(({ exam, state }, i) => views.findIndex((other) => other.exam.slug === exam.slug) === i || state !== "closed");
}

export function accountView(facts: AccountFacts): AccountView {
  const { email, newEmail, exam, today, plan, settings, access, receipts, hasMoreExams, refunds, sample } = facts;
  return {
    email,
    newEmail,
    exam,
    today,
    plan: plan && {
      ...plan,
      date: plan.examDate ? longDate(plan.examDate) : "No date yet",
      dateNote: plan.workingTowards && `Working towards ${dayAndMonth(plan.workingTowards, today)}.`,
      studyDays: studyDays(plan.minutes),
      isOver: plan.examDate !== null && plan.examDate <= today,
    },
    settings,
    isFree: access.length === 0,
    access: access.map(({ exam: name, until }) =>
      until < today
        ? { value: `Access ended on ${fullDate(until)}.`, note: `${access.length > 1 ? `${name}. ` : ""}Your results stay here.` }
        : { value: name, note: `Ends ${fullDate(until)}. It does not renew.` },
    ),
    receipts: receipts.map(({ id, date, totalCents, currency }) => ({ id, date: fullDate(date), money: money(totalCents, currency) })),
    hasMoreExams,
    refunds: refundViews(refunds, today),
    sample,
  };
}
