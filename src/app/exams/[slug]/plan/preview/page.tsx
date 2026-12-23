import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlanPreview } from "@/components/plan-preview/PlanPreview";
import { PreviewShell } from "@/components/plan-preview/PreviewShell";
import { examPages, getExamPage } from "@/data/exams/pages";

export const ensureStatic = "navigation";
// Prerendered per exam; the plan itself is read in the browser (it belongs to this guest).
export const instant = false;

export function generateStaticParams() {
  return examPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/plan/preview">): Promise<Metadata> {
  const exam = getExamPage((await params).slug);
  // A personal page: never indexed.
  return { title: `Your plan · ${exam?.shortName ?? "Plan"} · Readyline`, robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<"/exams/[slug]/plan/preview">) {
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <PreviewShell slug={exam.slug}>
      <PlanPreview exam={{ slug: exam.slug, shortName: exam.shortName, guideHref: exam.guideHref }} />
    </PreviewShell>
  );
}
