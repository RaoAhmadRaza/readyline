// The one button after a payment. Server only.
import "server-only";
import type { Receipt } from "@/components/checkout/types";
import { getExamPage } from "@/data/exams/pages";
import type { Account } from "@/mocks/auth";
import { mockHistory } from "@/mocks/mock-exam/history";

/** Mock 1 when it is planned for today, else the plan, else home. With two exams, the first one that has a plan. */
export function nextStep(account: Account, { items }: Pick<Receipt, "items">): { href: string; label: string } {
  const plans = items.map(({ slug }) => ({ slug, history: mockHistory(account, getExamPage(slug)!) }));
  const today = plans.find(({ history }) => history.started === 0 && history.plannedDates.includes(history.today));
  if (today) return { href: `/exams/${today.slug}/mocks`, label: "Start mock 1" };
  const planned = plans.find(({ history }) => history.plannedDates.length > 0);
  return planned ? { href: `/exams/${planned.slug}/my-plan`, label: "See my updated plan" } : { href: "/home", label: "Go to home" };
}
