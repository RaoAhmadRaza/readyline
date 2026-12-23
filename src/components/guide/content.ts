// Pure: what the guide overview works out from the section files (parsed in guide-section/content.ts).
import { formatDate, type SectionFile } from "../guide-section/content";

/** The build fails when a section's weight or question count drifts from the exam data. */
export function checkAgainstExam(sections: SectionFile[], examSections: { name: string; weight: number }[], examQuestions: number) {
  for (const { name, weight } of examSections) {
    const section = sections.find(({ title }) => title === name);
    if (!section) throw new Error(`Guide: no section file for "${name}"`);
    if (section.weightPct !== weight) throw new Error(`Guide: "${name}" has weightPct ${section.weightPct}, the exam data says ${weight}`);
    const questions = Math.round((examQuestions * weight) / 100);
    if (section.approxQuestions !== questions) {
      throw new Error(`Guide: "${name}" has approxQuestions ${section.approxQuestions}, ${weight}% of ${examQuestions} is ${questions}`);
    }
  }
  const extra = sections.find(({ title }) => !examSections.some(({ name }) => name === title));
  if (extra) throw new Error(`Guide: "${extra.title}" is not a section of this exam`);
}

/** Largest weight first; the file's `order` breaks ties. */
export const byWeight = (sections: SectionFile[]) => sections.toSorted((a, b) => b.weightPct - a.weightPct || a.order - b.order);

/** "4 sections · 15 topics · last checked 12 Dec 2026", leaving out what doesn't exist yet. */
export function metaLine(sections: SectionFile[]) {
  const topics = sections.reduce((sum, { topics }) => sum + topics.length, 0);
  const latest = sections.map(({ lastChecked }) => lastChecked).filter((date) => date !== null).toSorted().at(-1);
  return [
    `${sections.length} sections`,
    topics > 0 && `${topics} topics`,
    latest && `last checked ${formatDate(latest)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The build warning while any section is still a draft; null once none are. */
export function draftWarning(guides: { exam: string; sections: SectionFile[] }[]) {
  const drafts = guides.flatMap(({ exam, sections }) => sections.filter(({ draft }) => draft).map(({ section }) => `${exam}/${section}`));
  return drafts.length === 0
    ? null
    : `[guide] ${drafts.length} guide sections are drafts (draft: true): ${drafts.join(", ")}. Write and check them before launch.`;
}
