import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckResultPlaceholder } from "@/components/check/CheckResultPlaceholder";
import { exams } from "@/data/exams";

export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return exams.map(({ slug }) => ({ slug }));
}

export const metadata: Metadata = { title: "Your check result · Readyline", robots: { index: false } };

/** Placeholder until screen 6: proves the flow ends on a finished session. */
export default async function Page({ params }: PageProps<"/exams/[slug]/check/result">) {
  const { slug } = await params;
  const exam = exams.find((entry) => entry.slug === slug);
  if (!exam) notFound();
  return <CheckResultPlaceholder exam={{ slug: exam.slug, name: exam.name }} />;
}
