import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Look } from "@/components/look/Look";
import { PracticeRunner } from "@/components/practice/PracticeRunner";
import { exams } from "@/data/exams";
import { requireAccount } from "@/mocks/learner";

export const instant = false;

const examFor = (slug: string) => exams.find((exam) => exam.slug === slug);

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/practice/[set]">): Promise<Metadata> {
  const exam = examFor((await params).slug);
  return exam ? { title: `Practice · ${exam.name} · Readyline`, robots: { index: false, follow: false } } : {};
}

/** The page never reads the set: PracticeRunner asks the API, which checks that it is this learner's. */
export default async function Page({ params }: PageProps<"/exams/[slug]/practice/[set]">) {
  await requireAccount();
  const { slug, set } = await params;
  const exam = examFor(slug);
  if (!exam) notFound();
  return (
    <>
      <Look />
      <PracticeRunner key={set} exam={exam.slug} set={set} />
    </>
  );
}
