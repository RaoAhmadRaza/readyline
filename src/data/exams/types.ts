import type { QuestionPublic } from "@/components/question/types";

export type ExamSection = {
  name: string;
  /** Percent of the exam, from the official guide. */
  weight: number;
  /** About how many of the 60 scored questions: round(weight × 0.6). */
  approx: number;
  guideHref: string;
};

export type ExamFaq = { q: string; a: string };

/** One exam page. Every fact comes from the official guide; `null` means "not confirmed yet" and the row is not shown. */
export interface ExamPageData {
  slug: string;
  /** Old URL names of this exam, redirected (301) to the current one. Only names confirmed from official sources. */
  formerSlugs: string[];
  cloud: "COMMERCE CLOUD" | "SALES CLOUD";
  code: string;
  shortName: string;
  /** Wording waits for the legal check on exam names. */
  h1: string;
  sub: string;
  chips: string[];
  factsCheckedAt: string;
  facts: { label: string; value: string | null }[];
  factsSource: { url: string; checkedAt: string };
  /** Where a learner books the real exam. */
  bookingUrl: string;
  /** Sorted by weight, largest first. */
  sections: ExamSection[];
  sectionsNote?: string;
  /** Scored questions needed to pass, of 60: the pass percentage × 60, rounded. */
  passScore: number;
  /** "Two mocks in a row at N of 60 or more": the pass mark plus 10 points. */
  readyScore: number;
  /** Never part of the check or a mock pool. `draft` questions must not ship. */
  question1: QuestionPublic & { draft?: boolean };
  guideHref: string;
  price: { amount: number; currency: "USD"; confirmed: boolean };
  /** The "What paid adds" line in the price panel. */
  paidAdds: string;
  /** The same text feeds the FAQPage JSON-LD. */
  faq: ExamFaq[];
  /** Empty until verified from official sources; the line hides when empty. */
  formerNames: string[];
  status: "active" | "retired";
  replacedBy?: { name: string; href: string };
  seo: { title: string; titleShort: string; description: string };
  /** Who writes the questions. `null` until decided: the method row says so. */
  writtenBy: string | null;
}

export type ExamSource = Omit<ExamPageData, "faq">;
