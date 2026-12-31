import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount, SAMPLE_EMAIL } from "@/mocks/learner";
import { PracticeStart } from "@/components/practice-start/PracticeStart";

export const metadata: Metadata = { title: "Practice | Readyline", robots: { index: false } };
export const instant = false;

export default async function Page({
  params,
  searchParams,
}: PageProps<"/exams/[slug]/practice">) {
  const account = await requireAccount();
  const { slug } = await params;
  const query = await searchParams;
  const exam = getExamPage(slug);
  if (!exam) notFound();
  const section = typeof query.section === "string" ? query.section : undefined;
  const topic = typeof query.topic === "string" ? query.topic : undefined;
  return (
    <PracticeStart
      exam={exam}
      initialSection={section}
      initialTopic={topic}
      sampleLearner={account.email === SAMPLE_EMAIL}
    />
  );
}
