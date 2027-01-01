import { agentforceSalesConsultant } from "./agentforce-sales-consultant";
import { b2cCommerceDeveloper } from "./b2c-commerce-developer";
import { buildFaq } from "./faq";
import { isExamOpen } from "./open";
import type { ExamPageData, ExamSource } from "./types";

/** Used for the canonical URL and the JSON-LD. Set NEXT_PUBLIC_SITE_URL once the domain is chosen. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const withFaq = (source: ExamSource): ExamPageData => ({ ...source, faq: buildFaq(source) });

export const examPages: ExamPageData[] = [b2cCommerceDeveloper, agentforceSalesConsultant].map(withFaq);

export const getExamPage = (slug: string) => examPages.find((exam) => exam.slug === slug);

/** For a new plan: an exam that isn't open is as good as unknown. */
export const getOpenExam = (slug: string) => (isExamOpen(slug) ? getExamPage(slug) : undefined);

/** What still has to be confirmed before this page can ship. The build prints it. */
export function launchWarnings(exam: ExamPageData): string[] {
  return [
    ...exam.facts.filter(({ value }) => value === null).map(({ label }) => `fact "${label}" is not confirmed`),
    ...(exam.question1.draft ? [`question 1 (${exam.question1.ref}) is a draft`] : []),
    ...(exam.price.confirmed ? [] : ["price is not confirmed"]),
    ...(exam.writtenBy ? [] : ['"Written by" is not decided']),
  ].map((warning) => `[exam page] ${exam.slug}: ${warning}`);
}
