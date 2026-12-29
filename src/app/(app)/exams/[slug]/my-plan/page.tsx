import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { Placeholder } from "../../../Placeholder";

export const metadata: Metadata = { title: "Your plan | Readyline", robots: { index: false } };
export const instant = false;

// Placeholder: screen 22 builds this page.
export default async function Page({ params }: PageProps<"/exams/[slug]/my-plan">) {
  await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <Placeholder title="Your plan">
      <p>{exam.shortName}: this page is still to be built.</p>
    </Placeholder>
  );
}
