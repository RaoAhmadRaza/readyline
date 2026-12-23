import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { exams } from "@/data/exams";
import { checkItems } from "@/mocks/check/bank";
import { factsLine, parseSectionFile, placeOf, type SectionFile } from "./content";

const ROOT = path.join(process.cwd(), "content", "guide");
/** Both exams have 60 scored questions (exams.ts `meta`). */
const EXAM_QUESTIONS = 60;

type Exam = { slug: string; name: string };

// Read and linted once at build (module scope, synchronous): a broken topic fails the build.
const guides = new Map<string, { exam: Exam; sections: SectionFile[] }>(
  exams.map(({ slug, name }) => {
    const folder = path.join(ROOT, slug);
    // An exam with no guide folder yet has no section pages.
    const entries = existsSync(folder) ? readdirSync(folder, { withFileTypes: true }) : [];
    const files = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mdx"));
    const sections = files.map(({ name: file }) => parseSectionFile(readFileSync(path.join(folder, file), "utf8"), `content/guide/${slug}/${file}`));
    return [slug, { exam: { slug, name }, sections }] as const;
  }),
);

const drafts = [...guides.values()].flatMap(({ exam, sections }) => sections.filter(({ draft }) => draft).map(({ section }) => `${exam.slug}/${section}`));
if (drafts.length > 0) {
  console.warn(`[guide] ${drafts.length} guide sections are drafts (draft: true): ${drafts.join(", ")}. Write and check them before launch.`);
}

const publishedOf = (exam: string) => guides.get(exam)?.sections.filter(({ status }) => status === "published") ?? [];

/** Every prebuilt page: published sections only. */
export const sectionParams = () => [...guides.keys()].flatMap((slug) => publishedOf(slug).map(({ section }) => ({ slug, section })));

/** Which section each of this exam's check questions tests, for the marks-at-risk strip. */
function sectionOfChecks(exam: string, sections: SectionFile[]) {
  const slugOf = new Map(sections.map(({ title, section }) => [title, section]));
  return Object.fromEntries(
    [...(checkItems(exam, "A") ?? []), ...(checkItems(exam, "B") ?? [])]
      .filter(({ sectionName }) => slugOf.has(sectionName))
      .map(({ id, sectionName }) => [id, slugOf.get(sectionName)!]),
  );
}

export function sectionPage(examSlug: string, slug: string) {
  const guide = guides.get(examSlug);
  const published = publishedOf(examSlug);
  const section = published.find(({ section }) => section === slug);
  if (!guide || !section) return null;
  return {
    exam: guide.exam,
    section,
    place: placeOf(examSlug, slug, published),
    facts: factsLine(section, EXAM_QUESTIONS),
    sectionOf: sectionOfChecks(examSlug, published),
  };
}

export type SectionPage = NonNullable<ReturnType<typeof sectionPage>>;
