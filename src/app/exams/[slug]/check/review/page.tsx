import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultShell } from "@/components/result/ResultShell";
import { ReviewView } from "@/components/result/ReviewView";
import { checkQuestions } from "@/data/checks";
import { examPages, getExamPage } from "@/data/exams/pages";

export const ensureStatic = "navigation";
// The whole page depends on the exam and is prerendered per exam: there is no shared shell to stream into.
export const instant = false;

export function generateStaticParams() {
  return examPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/check/review">): Promise<Metadata> {
  const exam = getExamPage((await params).slug);
  return { title: `Your 10 answers · ${exam?.shortName ?? "Check"} · Readyline`, robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<"/exams/[slug]/check/review">) {
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <ResultShell slug={exam.slug}>
      <ReviewView slug={exam.slug} shortName={exam.shortName} questions={checkQuestions(exam.slug)} />
    </ResultShell>
  );
}
