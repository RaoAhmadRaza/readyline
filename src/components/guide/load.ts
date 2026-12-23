import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { examCards } from "@/data/examCards";
import { exams } from "@/data/exams";
import { checkItems } from "@/mocks/check/bank";
import { parseSectionFile, type SectionFile } from "../guide-section/content";
import { byWeight, checkAgainstExam, draftWarning, metaLine } from "./content";
import type { GuideSize } from "./personalise";

const ROOT = path.join(process.cwd(), "content", "guide");
/** Both exams have 60 scored questions (exams.ts `meta`). */
const EXAM_QUESTIONS = 60;

export type Guide = {
  exam: { slug: string; name: string };
  sections: SectionFile[];
  meta: string;
  /** For the personalisation script: published sections only, and which section each check question tests. */
  sizes: GuideSize[];
  sectionOf: Record<string, string>;
};

// Read once at build (module scope, synchronous: cacheComponents treats it as part of the static shell).
const guides = new Map<string, Guide>(
  exams.map(({ slug, name }) => {
    const folder = path.join(ROOT, slug);
    const sections = byWeight(
      readdirSync(folder)
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => parseSectionFile(readFileSync(path.join(folder, file), "utf8"), `content/guide/${slug}/${file}`)),
    );
    checkAgainstExam(sections, examCards.find((card) => card.slug === slug)!.sections, EXAM_QUESTIONS);

    const published = sections.filter(({ status }) => status === "published");
    const slugOf = new Map(published.map((section) => [section.title, section.section]));
    const sectionOf = Object.fromEntries(
      [...(checkItems(slug, "A") ?? []), ...(checkItems(slug, "B") ?? [])]
        .filter(({ sectionName }) => slugOf.has(sectionName))
        .map(({ id, sectionName }) => [id, slugOf.get(sectionName)!]),
    );
    const guide: Guide = {
      exam: { slug, name },
      sections,
      meta: metaLine(sections),
      sizes: published.map(({ section, title, approxQuestions }) => ({ slug: section, name: title, questions: approxQuestions })),
      sectionOf,
    };
    return [slug, guide] as const;
  }),
);

const warning = draftWarning([...guides.values()].map(({ exam, sections }) => ({ exam: exam.slug, sections })));
if (warning) console.warn(warning);

export const guideFor = (exam: string) => guides.get(exam);
