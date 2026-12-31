import "@/components/practice-start/practice-start.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticeStart } from "@/components/practice-start/PracticeStart";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { startFacts } from "@/mocks/practice/start";

export const metadata: Metadata = { title: "Practice · Readyline", robots: { index: false, follow: false } };
export const instant = false;

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default async function Page({ params, searchParams }: PageProps<"/exams/[slug]/practice">) {
  const account = await requireAccount();
  const { slug } = await params;
  const exam = getExamPage(slug);
  if (!exam) notFound();
  const { section, topic, size, sample } = await searchParams;
  const query = { section: one(section), topic: one(topic), size: one(size) };
  // A new address is a new choice, so the page starts again.
  return <PracticeStart key={JSON.stringify([slug, query])} facts={startFacts(account, exam, one(sample))} query={query} />;
}
