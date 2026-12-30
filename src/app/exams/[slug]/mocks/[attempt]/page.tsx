import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Look } from "@/components/look/Look";
import { MockRunner } from "@/components/mock-exam/MockRunner";
import { exams } from "@/data/exams";
import { requireAccount } from "@/mocks/learner";

export const instant = false;

const examFor = (slug: string) => exams.find((exam) => exam.slug === slug);

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/mocks/[attempt]">): Promise<Metadata> {
  const exam = examFor((await params).slug);
  return exam ? { title: `Mock · ${exam.name} · Readyline`, robots: { index: false, follow: false } } : {};
}

/** The page never reads the attempt: MockRunner asks the API, which checks that it is this learner's. */
export default async function Page({ params }: PageProps<"/exams/[slug]/mocks/[attempt]">) {
  await requireAccount();
  const { slug, attempt } = await params;
  const exam = examFor(slug);
  if (!exam) notFound();
  return (
    <>
      <Look />
      <MockRunner key={attempt} exam={{ slug: exam.slug, name: exam.name }} attempt={attempt} />
    </>
  );
}
