import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { examMono } from "@/components/exam/fonts";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { PlanSetup } from "@/components/plan/PlanSetup";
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
  return (
    <main className={`plan-page ${examMono.variable}`}>
      <AppTopBar
        backHref={`/exams/${exam.slug}/check/result`}
        backLabel="Back to my result"
        context="Your plan · Step 1 of 2"
        contextNarrow="Plan · 1/2"
      />
      <OfflineBar top={56} />
      <h1 className="plan-sr">Plan setup, step 1 of 2</h1>
      <div className="plan-main">
        <PlanSetup exam={{ slug: exam.slug }} />
      </div>
    </main>
  );
}
