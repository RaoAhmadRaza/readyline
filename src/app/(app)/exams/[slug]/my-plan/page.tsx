import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { examMono } from "@/components/exam/fonts";
import { myPlanView } from "@/components/my-plan/logic";
import { MyPlan } from "@/components/my-plan/MyPlan";
import { resultLcd } from "@/components/result/fonts";
import { HOME_CLOSED_COOKIE } from "@/config/cookies";
import { getExamPage } from "@/data/exams/pages";
import { accountSample } from "@/mocks/account/facts";
import { requireAccount } from "@/mocks/learner";
import { myPlanFacts } from "@/mocks/my-plan/facts";

export const metadata: Metadata = { title: "Your plan | Readyline", robots: { index: false } };
export const instant = false;

/** `?sample=` shows one of the states of src/mocks/account/facts.ts, on a development server only. */
export default async function Page({ params, searchParams }: PageProps<"/exams/[slug]/my-plan">) {
  const account = await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  const sample = accountSample(exam.slug, (await searchParams).sample);
  const view = myPlanView(myPlanFacts(account, exam, sample));
  const closedId = (await cookies()).get(HOME_CLOSED_COOKIE)?.value;
  return <MyPlan key={`${exam.slug}|${sample ?? ""}`} view={view} closedId={closedId} className={`${resultLcd.variable} ${examMono.variable}`} />;
}
