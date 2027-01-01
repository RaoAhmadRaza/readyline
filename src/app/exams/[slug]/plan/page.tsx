import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { examMono } from "@/components/exam/fonts";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { PlanSetup } from "@/components/plan/PlanSetup";
import { PlanSoon } from "@/components/plan/PlanSoon";
import { isExamOpen } from "@/data/exams/open";
import { examPages, getExamPage } from "@/data/exams/pages";

// Prerendered per exam; the answers, the guard and the time zone are read in the browser.
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return examPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/plan">): Promise<Metadata> {
  const exam = getExamPage((await params).slug);
  // An app screen: nothing here for search engines.
  return exam ? { title: `Your plan · ${exam.shortName} · Readyline`, robots: { index: false } } : {};
}

export default async function Page({ params }: PageProps<"/exams/[slug]/plan">) {
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  const isOpen = isExamOpen(exam.slug);
  return (
    <main className={`plan-page ${examMono.variable}`}>
      <AppTopBar
        backHref={`/exams/${exam.slug}/check/result`}
        backLabel="Back to my result"
        context={isOpen ? "Your plan · Step 1 of 2" : "Your plan"}
        contextNarrow={isOpen ? "Plan · 1/2" : "Your plan"}
      />
      <OfflineBar top={56} />
      <h1 className="plan-sr">{isOpen ? "Plan setup, step 1 of 2" : "Your plan"}</h1>
      <div className="plan-main">
        {isOpen ? <PlanSetup exam={{ slug: exam.slug }} /> : <PlanSoon name={exam.shortName} href={`/exams/${exam.slug}`} label="Back to the exam page" />}
      </div>
    </main>
  );
}
