import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { Placeholder } from "../../../Placeholder";

export const metadata: Metadata = { title: "Reviews | Readyline", robots: { index: false } };
export const instant = false;

// Placeholder: screen 21 builds this page.
export default async function Page({ params }: PageProps<"/exams/[slug]/reviews">) {
  await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <Placeholder title="Reviews">
      <p>{exam.shortName}: this page is still to be built.</p>
    </Placeholder>
  );
}
