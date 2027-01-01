import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppTopBar } from "@/components/app-bar/AppTopBar";
import { examMono } from "@/components/exam/fonts";
import { OfflineBar } from "@/components/offline/OfflineBar";
import { FirstSetup } from "@/components/start/FirstSetup";
import { PlanSoon } from "@/components/plan/PlanSoon";
import { isExamOpen } from "@/data/exams/open";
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

/** Offered once after a login without a plan. A learner who has the plan goes home. An exam that isn't open says so. */
export default async function Page({ searchParams }: PageProps<"/start">) {
  const { plans, checks } = await requireAccount();
  const query = await searchParams;
  const asked = typeof query.exam === "string" ? getExamPage(query.exam) : undefined;
  if (asked ? Object.hasOwn(plans, asked.slug) : Object.keys(plans).length > 0) redirect("/home");
  // Only open exams without a plan: this page never replaces one.
  const offered = examPages.filter(({ slug }) => isExamOpen(slug) && !Object.hasOwn(plans, slug));
  const known = [...Object.keys(checks), asked?.slug].filter((slug) => offered.some((exam) => exam.slug === slug)).at(-1);
  const closed = [asked, ...examPages.filter(({ slug }) => Object.hasOwn(checks, slug))].find((exam) => exam && !isExamOpen(exam.slug));
  const hasMovedCheck = query[MIGRATED] === "check";
  const homeHref = hasMovedCheck ? `/home?${MIGRATED}=check` : "/home";
  return (
    <main className={`plan-page start-page ${examMono.variable}`}>
      <AppTopBar backHref={homeHref} backLabel="Home" context="First set-up" contextNarrow="First set-up" />
      <OfflineBar top={56} />
      <div className="start-main">
        {offered.length === 0 && closed ? (
          <>
            <h1 className="plan-sr">Set up your plan</h1>
            <PlanSoon name={closed.shortName} href={homeHref} label="Go to home" />
          </>
        ) : (
          <>
            <div className="start-head">
              <h1 className="start-title">Set up your plan.</h1>
              <p className="start-line">Three quick questions. You can change your answers any time.</p>
              {closed && <p className="start-line">The plan and practice for {closed.shortName} are coming soon.</p>}
            </div>
            <FirstSetup
              exams={offered.map((exam) => ({ slug: exam.slug, name: exam.shortName, facts: factsLine(exam) }))}
              knownExam={known ?? null}
              checkedExams={examPages.filter((exam) => accountCheck(exam, checks[exam.slug])).map(({ slug }) => slug)}
              hasMovedCheck={hasMovedCheck}
            />
          </>
        )}
      </div>
    </main>
  );
}
