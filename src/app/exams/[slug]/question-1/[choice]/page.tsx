import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DONT_KNOW } from "@/components/exam/deviceState";
import { ExamPage } from "@/components/exam/ExamPage";
import { examPages, getExamPage, SITE_URL } from "@/data/exams/pages";
import { answerKeys } from "@/mocks/answers";
import { score } from "@/mocks/verdict";

export const ensureStatic = "navigation";
// Every block depends on the exam, and each exam is prerendered whole: there is no shared shell to stream into.
export const instant = false;

/** One answer page per option and "I don't know". Only reached by the no-JavaScript form post. */
export function generateStaticParams() {
  return examPages.flatMap(({ slug, question1 }) =>
    [...question1.options.map(({ id }) => id), DONT_KNOW].map((choice) => ({ slug, choice })),
  );
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/question-1/[choice]">): Promise<Metadata> {
  const exam = getExamPage((await params).slug);
  if (!exam) return {};
  return {
    metadataBase: new URL(SITE_URL),
    title: exam.seo.title,
    robots: { index: false },
    alternates: { canonical: `/exams/${exam.slug}` },
  };
}

export default async function AnswerPage({ params }: PageProps<"/exams/[slug]/question-1/[choice]">) {
  const { slug, choice } = await params;
  const exam = getExamPage(slug);
  const entry = exam && answerKeys[exam.question1.id];
  const dontKnow = choice === DONT_KNOW;
  if (!exam || !entry || (!dontKnow && !exam.question1.options.some(({ id }) => id === choice))) notFound();

  const selected = dontKnow ? [] : [choice];
  // Same scoring as POST /api/questions/[id]/check.
  const result = score(entry.question, entry.key, { selected, dontKnow });
  return <ExamPage exam={exam} answered={{ selected, dontKnow, result }} />;
}
