import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exams } from "@/data/exams";

// Placeholder: the study guide's "Practise" button links here for signed-in learners. Practice arrives with accounts.
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return exams.map(({ slug }) => ({ slug }));
}

export const metadata: Metadata = { title: "Practice · Readyline", robots: { index: false } };

export default async function Page({ params }: PageProps<"/exams/[slug]/practice">) {
  const { slug } = await params;
  const exam = exams.find((item) => item.slug === slug);
  if (!exam) notFound();
  return (
    <main style={{ padding: "4rem 1.5rem", maxWidth: "40rem", margin: "0 auto" }}>
      <h1>Practice: {exam.name}</h1>
      <p>Practice drills arrive with accounts.</p>
      <p>
        <Link href={`/exams/${slug}/guide`}>Back to the study guide</Link>
      </p>
    </main>
  );
}
