import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fullDate } from "@/components/checkout/logic";
import { ExamDay } from "@/components/exam-day/ExamDay";
import { examDayView, isAnswer } from "@/components/exam-day/logic";
import { getExamPage } from "@/data/exams/pages";
import { examDayFacts, examDaySample } from "@/mocks/exam-day/facts";
import { requireAccount } from "@/mocks/learner";

export const metadata: Metadata = { title: "Exam day | Readyline", robots: { index: false } };
export const instant = false;

/** `?answer=` was chosen on home. `?sample=` shows one of the states of src/mocks/exam-day/facts.ts, on a development server only. */
export default async function Page({ params, searchParams }: PageProps<"/exams/[slug]/exam-day">) {
  const account = await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  const { sample, answer } = await searchParams;
  const asked = isAnswer(answer) ? answer : null;
  const facts = examDayFacts(account, exam, examDaySample(account, exam.slug, sample, asked !== null));
  return <ExamDay exam={exam} view={examDayView({ ...facts, accessUntil: facts.accessUntil && fullDate(facts.accessUntil) })} asked={asked} />;
}
