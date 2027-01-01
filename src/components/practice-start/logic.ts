// What "Choose practice" (screen 18) shows and allows. Pure: the page, the sample server and `node --test` share it.
import { sectionSlug } from "@/components/home-screen/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import type { ExamSection } from "@/data/exams/types";
import { isEarlyScore, isUnderMinimum, percentOf, sectionScore, type MockResult, type SectionScores } from "@/lib/strength";
import { SIZES, type PracticeChoice, type PracticeSize, type SectionRow, type Topic } from "./types";

const FREE = QUESTION_BANK.freePerDay;

/** This section's share of the practice bank: 11% of 200 is 22. */
export const bankSize = (weight: number) => Math.round((QUESTION_BANK.practice * weight) / 100);

type RowsInput = {
  sections: readonly ExamSection[];
  mocks: readonly MockResult[];
  /** Finished practice. */
  practice: SectionScores;
  /** Marks at risk from the free check: they order the sections without a mock or practice. */
  check: readonly { section: string; atRisk: number }[] | null;
  /** Questions already seen, by section name. */
  seen: Record<string, number>;
  /** By section slug. */
  topics: Record<string, Topic[]>;
};

/** The most marks at risk first. With nothing measured, the exam's own weights. */
export function sectionRows({ sections, mocks, practice, check, seen, topics }: RowsInput): SectionRow[] {
  return sections
    .map((section) => {
      const { name, weight, approx } = section;
      const slug = sectionSlug(section);
      const score = sectionScore(mocks, practice, name);
      const total = bankSize(weight);
      const strength = score.of > 0 ? { pct: percentOf(score), isWeak: isUnderMinimum(score), isEarly: isEarlyScore(score) } : null;
      const atRisk = score.of > 0 ? (approx * (score.of - score.right)) / score.of : (check?.find((row) => row.section === name)?.atRisk ?? 0);
      return { atRisk, row: { slug, name, weight, strength, unseen: Math.max(0, total - (seen[name] ?? 0)), total, topics: topics[slug] ?? [] } };
    })
    .toSorted((a, b) => b.atRisk - a.atRisk || b.row.weight - a.row.weight)
    .map(({ row }) => row);
}

/** The chosen section's questions, or the whole bank's. */
export function countsFor(rows: readonly SectionRow[], section: string) {
  const chosen = rows.filter(({ slug }) => section === "all" || slug === section);
  return {
    unseen: chosen.reduce((sum, { unseen }) => sum + unseen, 0),
    total: chosen.reduce((sum, { total }) => sum + total, 0),
  };
}

/** How many questions the set will hold. */
export const setLength = (size: PracticeSize, freeLeft: number | null) => (freeLeft === null ? size : Math.min(size, freeLeft));

/** Why this size can't be chosen, or null. The smallest always can: it holds what is left. */
export function blockedReason(size: PracticeSize, total: number, freeLeft: number | null): string | null {
  if (size === SIZES[0]) return null;
  if (freeLeft !== null && size > freeLeft) return freeLeft < FREE ? `Only ${freeLeft} free ${freeLeft === 1 ? "question" : "questions"} left today.` : `A free account gets ${FREE} new questions a day.`;
  return size > total ? `This section has ${total} questions.` : null;
}

/** Said when the set needs more questions than are new. With none new, the section says so itself. */
export function seenNote(length: number, unseen: number): string | null {
  if (unseen === 0 || length <= unseen) return null;
  return `Only ${unseen} new ${unseen === 1 ? "question" : "questions"} left. The rest will be ones you've seen.`;
}

export function startLabel({ section, topic, size }: PracticeChoice, rows: readonly SectionRow[], freeLeft: number | null) {
  const row = rows.find(({ slug }) => slug === section);
  const length = setLength(size, freeLeft);
  const what = row ? (row.topics.find(({ id }) => id === topic)?.title ?? row.name) : "mixed";
  return `Start ${length} ${what} ${length === 1 ? "question" : "questions"}`;
}

export type StartQuery = { section?: string; topic?: string; size?: string };

/** The address wins over what was remembered; anything that doesn't fit this exam or this learner is dropped. */
export function initialChoice(rows: readonly SectionRow[], freeLeft: number | null, query: StartQuery, saved: unknown): PracticeChoice {
  const stored = (typeof saved === "object" && saved !== null ? saved : {}) as Partial<Record<keyof PracticeChoice, unknown>>;
  const isSection = (value: unknown): value is string => value === "all" || rows.some(({ slug }) => slug === value);
  const has = (section: string, topic: unknown): topic is string => rows.some(({ slug, topics }) => slug === section && topics.some(({ id }) => id === topic));

  const fromTopic = rows.find(({ topics }) => topics.some(({ id }) => id === query.topic))?.slug;
  const section = [query.section, fromTopic, stored.section].find(isSection) ?? "all";
  // A topic in the address counts alone; the remembered one only when nothing was asked for.
  const wanted = query.topic ?? (query.section === undefined ? stored.topic : undefined);
  const topic = has(section, wanted) ? wanted : null;

  const { total } = countsFor(rows, section);
  // The plan also asks for 15 or 25: the next size holds them, so finishing the set ticks the task.
  const size = SIZES.find((n) => n >= Number(query.size ?? stored.size)) ?? SIZES[0];
  return { section, topic, size: blockedReason(size, total, freeLeft) ? SIZES[0] : size, mode: stored.mode === "exam" ? "exam" : "practice" };
}
