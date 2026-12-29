import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExamPage } from "@/data/exams/pages";
import { requireAccount } from "@/mocks/learner";
import { Placeholder } from "../../../Placeholder";

export const metadata: Metadata = { title: "Mocks | Readyline", robots: { index: false } };
export const instant = false;

// Placeholder: screens 24 and 26 build this page.
export default async function Page({ params }: PageProps<"/exams/[slug]/mocks">) {
  await requireAccount();
  const exam = getExamPage((await params).slug);
  if (!exam) notFound();
  return (
    <Placeholder title="Mocks">
      <p>{exam.shortName}: this page is still to be built.</p>
    </Placeholder>
  );
}
