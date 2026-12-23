import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuideSection } from "@/components/guide-section/GuideSection";
import { sectionPage, sectionParams } from "@/components/guide-section/load";
import { SITE_URL } from "@/data/examCards";

// Every published section is prerendered whole, like the exam page (screen 2).
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams() {
  return sectionParams();
}

export async function generateMetadata({ params }: PageProps<"/exams/[slug]/guide/[section]">): Promise<Metadata> {
  const { slug, section } = await params;
  const page = sectionPage(slug, section);
  if (!page) return {};
  return {
    metadataBase: new URL(SITE_URL),
    title: `${page.section.title}: ${page.exam.name} study guide | Readyline`,
    description: page.section.summary,
    alternates: { canonical: `/exams/${slug}/guide/${section}` },
  };
}

export default async function Page({ params }: PageProps<"/exams/[slug]/guide/[section]">) {
  const { slug, section } = await params;
  const page = sectionPage(slug, section);
  if (!page) notFound();
  return <GuideSection page={page} />;
}
