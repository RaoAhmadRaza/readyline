import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamPage } from "@/components/exam/ExamPage";
import { examPages, getExamPage, launchWarnings, SITE_URL } from "@/data/exams/pages";

export const ensureStatic = "navigation";
// Every block depends on the exam, and each exam is prerendered whole: there is no shared shell to stream into.
export const instant = false;

export function generateStaticParams() {
  // Prints what must be confirmed before launch, so a draft can't ship unnoticed.
  examPages.flatMap(launchWarnings).forEach((warning) => console.warn(warning));
  return examPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]">): Promise<Metadata> {
  const exam = getExamPage((await params).slug);
  if (!exam) return {};
  return {
    metadataBase: new URL(SITE_URL),
    title: exam.seo.title,
    description: exam.seo.description,
    alternates: { canonical: `/exams/${exam.slug}` },
    openGraph: { title: exam.seo.titleShort, description: exam.seo.description, url: `/exams/${exam.slug}`, type: "website" },
  };
}

export default async function Page({ params }: PageProps<"/exams/[slug]">) {
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return <ExamPage exam={exam} />;
}
