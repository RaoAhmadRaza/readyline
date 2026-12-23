import type { ExamPageData } from "@/data/exams/types";

/** BreadcrumbList and FAQPage only: no ratings, reviews or prices. FAQ text is the same as on screen. */
export const examJsonLd = (exam: ExamPageData, siteUrl: string) => [
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Exams", item: `${siteUrl}/exams` },
      { "@type": "ListItem", position: 2, name: exam.shortName, item: `${siteUrl}/exams/${exam.slug}` },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: exam.faq.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  },
];
