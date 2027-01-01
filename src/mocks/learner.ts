// What the signed-in menu shows, and the login check every signed-in page shares. Sample data until Supabase.
import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { EXAM_COOKIE, EXAM_COOKIE_MAX_AGE_S, PATH_HEADER, SESSION_COOKIE } from "@/config/cookies";
import { examPages, getExamPage } from "@/data/exams/pages";
import { loginPath, nextPath } from "@/lib/nextPath";
import { accountForSession, type Account } from "./auth";
import { lastAccess } from "./checkout/orders";
import { reviewsDue, SAMPLE_EMAIL } from "./home";

export const examCookie = (slug: string) => ({ name: EXAM_COOKIE, value: slug, sameSite: "lax" as const, path: "/", maxAge: EXAM_COOKIE_MAX_AGE_S });

export { SAMPLE_EMAIL };

export type MenuLearner = {
  email: string;
  /** First letter of the email, upper case. */
  initial: string;
  /** Exams with a plan, a check or access that was paid. A learner with none of them gets every exam, so they can choose one. */
  exams: { slug: string; shortName: string }[];
  activeExam: string;
  reviewsDue: number;
};

export function menuLearner(account: Pick<Account, "id" | "email" | "checks" | "plans">, chosenExam?: string): MenuLearner {
  const own = examPages.filter(({ slug }) => Object.hasOwn(account.plans, slug) || Object.hasOwn(account.checks, slug) || lastAccess(account, slug) !== null);
  const exams = (own.length > 0 ? own : examPages).map(({ slug, shortName }) => ({ slug, shortName }));
  const latest = Object.keys(account.plans).at(-1) ?? Object.keys(account.checks).at(-1);
  const active = [chosenExam, latest].find((slug) => exams.some((exam) => exam.slug === slug)) ?? exams[0].slug;
  return {
    email: account.email,
    initial: account.email.slice(0, 1).toUpperCase(),
    exams,
    activeExam: active,
    reviewsDue: reviewsDue(account, getExamPage(active)!),
  };
}

/** The signed-in account, or null. Read once per request. */
export const currentAccount = cache(async () => {
  await connection(); // the session's age is read from the clock
  return accountForSession((await cookies()).get(SESSION_COOKIE)?.value);
});

/** The exam chosen in the menu, if any. menuLearner() checks that it is one of the learner's. */
export const currentExam = async () => (await cookies()).get(EXAM_COOKIE)?.value;

/** The signed-in account, or the login page, which returns here afterwards. Call it in any page that shows a learner's data. */
export async function requireAccount(): Promise<Account> {
  const account = await currentAccount();
  if (!account) redirect(loginPath(nextPath((await headers()).get(PATH_HEADER))));
  return account;
}
