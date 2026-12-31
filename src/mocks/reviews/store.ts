// The sample review list: which questions a learner still gets wrong, and the sessions that move them on. Server only.
import "server-only";
import { randomUUID } from "node:crypto";
import { afterAnswer, dueMistakes, reviewMinutes } from "@/components/reviews/logic";
import type { Mistake } from "@/components/reviews/types";
import { REVIEWS } from "@/config/reviews";
import { bankItem, toAnswerKey, toPublic } from "@/mocks/check/bank";
import { practiceItems, type PracticeItem } from "@/mocks/practice/bank";
import { addSet, resultFor, savedOf, type PracticeSet } from "@/mocks/practice/store";
import { SAMPLES, sampleMistakes, sampleSaved, type SampleName } from "./sample";

export type ReviewList = { mistakes: Mistake[]; cleared: number };
type Sample = ReviewList & { name: SampleName };
/** `ids[i]` is the mistake behind question i + 1 of the set. */
type Session = { set: PracticeSet; ids: string[]; on: string };

// ponytail: one process's memory, lost on restart. Swap for Supabase tables behind these functions.
type Memory = { samples: Map<string, Sample>; sessions: Map<string, Session[]> };
const holder = globalThis as typeof globalThis & { __rlReviews?: Memory };
const memory: Memory = (holder.__rlReviews ??= { samples: new Map(), sessions: new Map() });

const keyOf = (accountId: string, exam: string) => `${accountId}/${exam}`;

/** The question with its answer, or null for a sample that is only a line of text. */
export function itemOf(id: string): PracticeItem | null {
  const checked = bankItem(id);
  if (checked) return { question: toPublic(checked), key: toAnswerKey(checked) };
  return practiceItems.find(({ question }) => question.id === id) ?? null;
}

/** Gives this learner a sample list. Without a name, the one they have stays. */
export function openSample(accountId: string, exam: string, sectionNames: Record<string, string>, name?: SampleName): Sample {
  const key = keyOf(accountId, exam);
  const existing = memory.samples.get(key);
  if (existing && (name === undefined || existing.name === name)) return existing;
  const sample = { name: name ?? "day", ...sampleMistakes(name ?? "day", sectionNames) };
  memory.samples.set(key, sample);
  memory.sessions.delete(key);
  const saved = savedOf(accountId);
  if (name) saved.clear();
  if (saved.size === 0) for (const [id, savedAt] of sampleSaved(sample.name)) saved.set(id, savedAt);
  return sample;
}

/** The account was deleted. */
export function forgetReviews(accountId: string) {
  for (const map of [memory.samples, memory.sessions]) for (const key of map.keys()) if (key.startsWith(`${accountId}/`)) map.delete(key);
}

export const sampleOf = (accountId: string, exam: string) => memory.samples.get(keyOf(accountId, exam)) ?? null;
export const isSampleName = (value: unknown): value is SampleName => SAMPLES.some((name) => name === value);

/** The list as it stands after every answer given in this learner's sessions. */
export function listNow(accountId: string, exam: string, start: ReviewList): ReviewList & { practisedOn: Map<string, string> } {
  const left = new Map(start.mistakes.map((mistake) => [mistake.id, mistake]));
  const practisedOn = new Map<string, string>();
  let { cleared } = start;
  for (const { set, ids, on } of memory.sessions.get(keyOf(accountId, exam)) ?? []) {
    ids.forEach((id, i) => {
      const mistake = left.get(id);
      if (!mistake || !set.given[i + 1]) return;
      practisedOn.set(id, on);
      const after = afterAnswer(mistake, resultFor(set, i + 1).correct, on);
      if (after) return left.set(id, after);
      left.delete(id);
      cleared++;
    });
  }
  return { mistakes: [...left.values()], cleared, practisedOn };
}

/** Today's reviews of the sample learner, for the home screen's plan and the menu. */
export function sampleReviews(accountId: string, exam: string, sectionNames: Record<string, string>, today: string) {
  const sample = openSample(accountId, exam, sectionNames);
  const left = dueMistakes(listNow(accountId, exam, sample).mistakes, today).length;
  const count = left || dueMistakes(sample.mistakes, today).length;
  return { count, minutes: reviewMinutes(count), isDone: left === 0 };
}

/** A practice set (19) made of these mistakes. `isReview`: each question says how long it waited. */
export function startSession(accountId: string, exam: string, mistakes: readonly Mistake[], { name, isReview, on }: { name: string; isReview: boolean; on: string }) {
  const set: PracticeSet = {
    id: randomUUID(),
    exam,
    style: "practice",
    name,
    isMixed: isReview || new Set(mistakes.map(({ section }) => section)).size > 1,
    items: mistakes.map(({ id, section }, i) => {
      // ponytail: most samples are only a line of text, so they borrow one of the four full questions until real ones exist.
      const { question, key } = itemOf(id) ?? practiceItems[i % practiceItems.length];
      return { question: { ...question, section }, key };
    }),
    ...(isReview ? { reviewDays: mistakes.map(({ step }) => REVIEWS.intervals[step]) } : {}),
    isCounted: true,
    current: 1,
    given: {},
    flagged: new Set(),
    isFinished: false,
  };
  addSet(accountId, set);
  const key = keyOf(accountId, exam);
  memory.sessions.set(key, [...(memory.sessions.get(key) ?? []), { set, ids: mistakes.map(({ id }) => id), on }]);
  return set;
}

/** A miss on `date` that has had no review yet. */
export const firstMiss = (mistake: Omit<Mistake, "missed" | "step" | "last">, date: string): Mistake => ({ ...mistake, missed: 1, step: 0, last: date });
