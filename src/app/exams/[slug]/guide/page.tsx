import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideOverview } from "@/components/guide/GuideOverview";
import { guideFor } from "@/components/guide/load";
import { SITE_URL } from "@/data/examCards";
import { exams } from "@/data/exams";

// Same route setup as the exam page (screen 2): every exam is prerendered whole.
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return exams.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/guide">): Promise<Metadata> {
  const guide = guideFor((await params).slug);
  if (!guide) return {};
  const { name, slug } = guide.exam;
  const hasContent = guide.sections.some(({ status }) => status === "published");
  return {
    metadataBase: new URL(SITE_URL),
    title: `${name} study guide: every exam section, free | Readyline`,
    description: `A free study guide for every ${name} exam section, written from the official documentation, with a quick check after each topic.`,
    alternates: { canonical: `/exams/${slug}/guide` },
    // A guide with no written section yet has nothing for search engines.
    robots: hasContent ? undefined : { index: false },
  };
}

export default async function Page({ params }: PageProps<"/exams/[slug]/guide">) {
  const guide = guideFor((await params).slug);
  if (!guide) notFound();
  return <GuideOverview guide={guide} />;
}
