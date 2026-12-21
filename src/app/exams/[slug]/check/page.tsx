import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckRunner } from "@/components/check/CheckRunner";
import { exams } from "@/data/exams";

// Same route setup as the exam page (screen 2): every exam is prerendered whole; the runner is client-side.
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return exams.map(({ slug }) => ({ slug }));
}

const examFor = (slug: string) => exams.find((exam) => exam.slug === slug);

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/check">): Promise<Metadata> {
  const exam = examFor((await params).slug);
  // An app screen: nothing here for search engines.
  return exam ? { title: `10-question check · ${exam.name} · Readyline`, robots: { index: false } } : {};
}

export default async function Page({ params }: PageProps<"/exams/[slug]/check">) {
  const exam = examFor((await params).slug);
  if (!exam) notFound();
  return <CheckRunner exam={{ slug: exam.slug, name: exam.name }} />;
}
