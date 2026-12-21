import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { examPages, getExamPage } from "@/data/exams/pages";

export const metadata: Metadata = { title: "Your plan · Readyline", robots: { index: false } };

export function generateStaticParams() {
  return examPages.map(({ slug }) => ({ slug }));
}

/** Placeholder until screen 8 (plan preview): proves plan setup lands here. */
export default async function Page({ params }: PageProps<"/exams/[slug]/plan/preview">) {
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <main className="min-h-dvh bg-cloud text-navy">
      <AppTopBar backHref={`/exams/${exam.slug}/plan`} backLabel="Change my answers" context="Your plan · Step 2 of 2" contextNarrow="Plan · 2/2" />
      <div className="mx-auto max-w-[640px] px-6 py-20">
        <h1 className="font-display text-4xl font-extrabold">Your plan is ready</h1>
        <p className="mt-4 text-lg text-slate">The plan preview is coming soon. Your answers are kept on this device.</p>
        <Link href={`/exams/${exam.slug}/plan`} prefetch={false} className="mt-8 inline-block font-semibold underline underline-offset-4">
          Change my answers
        </Link>
      </div>
    </main>
  );
}
