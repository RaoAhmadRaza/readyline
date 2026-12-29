import type { Metadata } from "next";
import { cookies } from "next/headers";
import { HomeScreen } from "@/components/home-screen/HomeScreen";
import { HOME_CLOSED_COOKIE } from "@/config/cookies";
import { getExamPage } from "@/data/exams/pages";
import { homeFacts } from "@/mocks/home";
import { currentExam, menuLearner, requireAccount } from "@/mocks/learner";

export const metadata: Metadata = { title: "Your home | Readyline", robots: { index: false } };
export const instant = false;

/** `?state=` shows one of the sample learner's states, on a development server only. */
export default async function Page({ searchParams }: PageProps<"/home">) {
  const account = await requireAccount();
  const { activeExam } = menuLearner(account, await currentExam());
  const { state } = await searchParams;
  const facts = homeFacts(account, getExamPage(activeExam)!, { state: typeof state === "string" ? state : undefined });
  return <HomeScreen facts={facts} closedId={(await cookies()).get(HOME_CLOSED_COOKIE)?.value} />;
}
