import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultShell } from "@/components/result/ResultShell";
import { ResultView } from "@/components/result/ResultView";
import { checkQuestions } from "@/data/checks";
import { examPages, getExamPage } from "@/data/exams/pages";

export const ensureStatic = "navigation";
// The whole page depends on the exam and is prerendered per exam: there is no shared shell to stream into.
export const instant = false;

export function generateStaticParams() {
  // Prints what must be written or checked before launch.
  for (const { slug } of examPages) {
    const drafts = checkQuestions(slug).filter(({ draft }) => draft);
    if (drafts.length) console.warn(`[check] ${slug}: ${drafts.length} draft check questions (${drafts.map(({ ref }) => ref).join(", ")})`);
  }
  return examPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/check/result">): Promise<Metadata> {
  const exam = getExamPage((await params).slug);
  // A personal page: never indexed.
  return { title: `Your check result · ${exam?.shortName ?? "Check"} · Readyline`, robots: { index: false, follow: false } };
}

export default async function Page({ params }: PageProps<"/exams/[slug]/check/result">) {
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <ResultShell slug={exam.slug}>
      <ResultView
        slug={exam.slug}
        shortName={exam.shortName}
        sections={exam.sections.map(({ name, approx, weight, guideHref }) => ({ section: name, examQuestions: approx, weightPct: weight, guideHref }))}
        passScore={exam.passScore}
        guideHref={exam.guideHref}
        questions={checkQuestions(exam.slug).map(({ id, ref, section, summary }) => ({ id, ref, section, summary }))}
      />
    </ResultShell>
  );
}
