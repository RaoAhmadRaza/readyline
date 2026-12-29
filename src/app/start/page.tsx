import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { examMono } from "@/components/exam/fonts";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { FirstSetup } from "@/components/start/FirstSetup";
import { examPages, getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { MIGRATED } from "@/lib/afterLogin";
import { requireAccount } from "@/mocks/learner";
import { accountCheck } from "@/mocks/planStore";

export const metadata: Metadata = { title: "Set up your plan | Readyline", robots: { index: false } };
export const instant = false;

const fact = (exam: ExamPageData, label: string) => exam.facts.find((item) => item.label === label)?.value;

/** "60 questions · 105 minutes", without a fact that isn't confirmed. */
function factsLine(exam: ExamPageData) {
  const questions = fact(exam, "Scored questions");
  return [questions && `${questions} questions`, fact(exam, "Time")].filter(Boolean).join(" · ");
}

/** Offered once after a login without a plan. A learner who has the plan goes home. */
export default async function Page({ searchParams }: PageProps<"/start">) {
  const { plans, checks } = await requireAccount();
  const query = await searchParams;
  const asked = typeof query.exam === "string" ? getExamPage(query.exam)?.slug : undefined;
  if (asked ? Object.hasOwn(plans, asked) : Object.keys(plans).length > 0) redirect("/home");
  const hasMovedCheck = query[MIGRATED] === "check";
  return (
    <main className={`plan-page start-page ${examMono.variable}`}>
      <AppTopBar backHref={hasMovedCheck ? `/home?${MIGRATED}=check` : "/home"} backLabel="Home" context="First set-up" contextNarrow="First set-up" />
      <OfflineBar top={56} />
      <div className="start-main">
        <div className="start-head">
          <h1 className="start-title">Set up your plan.</h1>
          <p className="start-line">Three quick questions. You can change your answers any time.</p>
        </div>
        <FirstSetup
          // Only exams without a plan: this page never replaces one.
          exams={examPages.filter(({ slug }) => !Object.hasOwn(plans, slug)).map((exam) => ({ slug: exam.slug, name: exam.shortName, facts: factsLine(exam) }))}
          knownExam={asked ?? Object.keys(checks).at(-1) ?? null}
          checkedExams={examPages.filter((exam) => accountCheck(exam, checks[exam.slug])).map(({ slug }) => slug)}
          hasMovedCheck={hasMovedCheck}
        />
      </div>
    </main>
  );
}
