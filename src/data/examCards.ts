// The /exams cards. Name, cloud and facts come from exams.ts; weights are from the official exam guides.
// When screen 2 lands, derive these from src/data/exams/<slug>.ts instead (same facts, same weights).
import type { ExamCard } from "@/components/exams/logic";
import { exams } from "./exams";

const EXTRA: Record<(typeof exams)[number]["slug"], Pick<ExamCard, "factsCheckedAt" | "sections" | "status" | "cover">> = {
  "b2c-commerce-developer": {
    factsCheckedAt: "12 Dec 2026",
    status: "active",
    cover: "b2c",
    sections: [
      { name: "Application development", weight: 53 },
      { name: "Data management using Business Manager", weight: 24 },
      { name: "Work with a B2C site", weight: 12 },
      { name: "Setup", weight: 11 },
    ],
  },
  "agentforce-sales-consultant": {
    factsCheckedAt: "12 Dec 2026",
    status: "active",
    cover: "agentforce",
    sections: [
      { name: "Consulting and implementation strategies", weight: 25 },
      { name: "Practical application", weight: 24 },
      { name: "Sales lifecycle", weight: 20 },
      { name: "Data management", weight: 18 },
      { name: "Predictive and generative AI", weight: 13 },
    ],
  },
};

export const examCards: ExamCard[] = exams.map((exam) => ({
  slug: exam.slug,
  cloud: exam.cloud,
  shortName: exam.name,
  facts: exam.meta,
  ...EXTRA[exam.slug],
}));

/** Wording waits for the legal check on exam names. */
export const EXAMS_SEO = {
  title: "Salesforce exam practice: B2C Commerce Developer and Agentforce Sales Consultant | Readyline",
  titleShort: "Salesforce exam practice: pick your exam | Readyline",
  description: "Pick your Salesforce exam and answer a free question now. Original questions, every option explained, no account.",
};

/** Absolute URLs for JSON-LD. Set NEXT_PUBLIC_SITE_URL once the domain is known. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
