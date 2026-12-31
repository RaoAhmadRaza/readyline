import type { Metadata } from "next";
import { Account } from "@/components/account/Account";
import { accountView } from "@/components/account/logic";
import { getExamPage } from "@/data/exams/pages";
import { accountFacts, accountSample } from "@/mocks/account/facts";
import { currentExam, menuLearner, requireAccount } from "@/mocks/learner";

export const metadata: Metadata = { title: "Account | Readyline", robots: { index: false } };
export const instant = false;

/** About the exam chosen in the menu. `?sample=` shows one of the states of src/mocks/account/facts.ts, on a development server only. */
export default async function Page({ searchParams }: PageProps<"/account">) {
  const account = await requireAccount();
  const exam = getExamPage(menuLearner(account, await currentExam()).activeExam)!;
  const sample = accountSample(exam.slug, (await searchParams).sample);
  // The key: another exam or sample starts its rows from its own values.
  return <Account key={`${exam.slug}|${sample ?? ""}`} view={accountView(accountFacts(account, exam, sample))} />;
}
