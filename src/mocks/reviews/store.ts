// The sample review list: which questions a learner still gets wrong, and the sessions that move them on. Server only.
import "server-only";
import { randomUUID } from "node:crypto";
import { sectionSlug, type HomeExam } from "@/components/home-screen/logic";
import { daysBetween, todayIn } from "@/components/plan/logic";
import { afterAnswer, dueMistakes } from "@/components/reviews/logic";
import type { Mistake } from "@/components/reviews/types";
import { REVIEWS } from "@/config/reviews";
import { checkQuestions } from "@/data/checks";
import { addDays } from "@/lib/planBuilder";
import type { ReviewList as PlanReviews } from "@/lib/planReviews";
import type { Account } from "@/mocks/auth";
import { bankItem, toAnswerKey, toPublic } from "@/mocks/check/bank";
import { dayFor, isSampleLearner, SAMPLE_LEARNER, type Learner } from "@/mocks/mock-exam/history";
import { practiceItems, type PracticeItem } from "@/mocks/practice/bank";
import { addSet, resultFor, savedOf, setsOf, type PracticeSet } from "@/mocks/practice/store";
import { SAMPLES, sampleMistakes, sampleSaved, type SampleName } from "./sample";

/** `since`: answers from before this moment don't count. */
export type ReviewList = { mistakes: Mistake[]; cleared: number; since?: number };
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
  const sample = { name: name ?? "day", ...sampleMistakes(name ?? "day", sectionNames), ...(name ? { since: Date.now() } : {}) };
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

/**
 * Every marked answer that can change the list, oldest first: from its own sessions, and from sets started on screen 18.
 * Mock answers are kept somewhere else (src/mocks/mock-exam/store.ts), so they never come in here.
 */
function answersOf(accountId: string, exam: string) {
  const sessions = memory.sessions.get(keyOf(accountId, exam)) ?? [];
  return setsOf(accountId)
    .filter((set) => set.exam === exam)
    .flatMap((set) => {
      const session = sessions.find((own) => own.set === set);
      if (!session && !set.startedOn) return []; // one of the sample sets
      return Object.entries(set.markedAt ?? {}).map(([n, at]) => ({ set, n: Number(n), at, session }));
    })
    .toSorted((a, b) => a.at - b.at);
}

/** The list as it stands after every answer this learner gave, `before` a day if given. `today`: their date now, which the sample learner's list fixes. */
export function listNow(account: Learner, exam: string, start: ReviewList, today: string, before?: string): ReviewList & { practisedOn: Map<string, string> } {
  const left = new Map(start.mistakes.map((mistake) => [mistake.id, mistake]));
  const practisedOn = new Map<string, string>();
  const shift = daysBetween(dayFor(account, exam), today);
  let { cleared } = start;
  for (const { set, n, at, session } of answersOf(account.id, exam)) {
    if (at < (start.since ?? 0)) continue;
    const { question, key } = set.items[n - 1];
    const id = session ? session.ids[n - 1] : question.id;
    const on = session ? session.on : addDays(dayFor(account, exam, at), shift);
    if (before && on >= before) continue;
    const isRight = resultFor(set, n).correct;
    const mistake = left.get(id);
    if (!session) {
      // Ordinary practice only adds misses. Moving on is what reviews are for.
      if (!isRight) left.set(id, mistake ? afterAnswer(mistake, false, on)! : firstMiss({ id, text: question.text, topic: key.guide.title, section: question.section ?? set.name }, on));
      continue;
    }
    if (!mistake) continue;
    practisedOn.set(id, on);
    const after = afterAnswer(mistake, isRight, on);
    if (after) {
      left.set(id, after);
      continue;
    }
    left.delete(id);
    cleared++;
  }
  return { mistakes: [...left.values()], cleared, practisedOn };
}

/** A learner as their review list needs them. */
type Owner = Pick<Account, "id" | "email" | "checks" | "plans">;
type Exam = Pick<HomeExam, "slug" | "sections">;

export const namesOf = ({ sections }: Pick<Exam, "sections">) => Object.fromEntries(sections.map((section) => [sectionSlug(section), section.name]));
export const timeZoneOf = (account: Owner, exam: string) => (Object.hasOwn(account.plans, exam) ? account.plans[exam].inputs?.timeZone : undefined) ?? "UTC";
export const checkAnswersOf = ({ checks }: Owner, exam: string) => (Object.hasOwn(checks, exam) ? checks[exam] : {});

/** Where a learner's own list starts: what they missed in the free check. listNow() adds their practice. */
function fromCheck(account: Owner, exam: Exam): ReviewList {
  const timeZone = timeZoneOf(account, exam.slug);
  const sectionOf = new Map(checkQuestions(exam.slug).map(({ id, section }) => [id, section]));
  const mistakes = Object.entries(checkAnswersOf(account, exam.slug)).flatMap(([id, { correct, at }]): Mistake[] => {
    const item = itemOf(id);
    const section = sectionOf.get(id);
    if (correct || !item || !section) return [];
    return [firstMiss({ id, text: item.question.text, topic: item.key.guide.title, section }, todayIn(timeZone, Date.parse(at)))];
  });
  return { mistakes, cleared: 0 };
}

/** A learner's own list today. `morning`: the same list when the day began. */
export function standing(account: Owner, exam: Exam, asked?: string) {
  if (isSampleLearner(account, exam.slug)) openSample(account.id, exam.slug, namesOf(exam));
  const sample = sampleOf(account.id, exam.slug);
  const today = asked ?? (sample ? SAMPLE_LEARNER.today : dayFor(account, exam.slug));
  const start = sample ?? fromCheck(account, exam);
  return { today, ...listNow(account, exam.slug, start, today), morning: listNow(account, exam.slug, start, today, today).mistakes };
}

/** Reviews still due today, on every page. */
export function dueCount(account: Owner, exam: Exam) {
  const { mistakes, today } = standing(account, exam);
  return dueMistakes(mistakes, today).length;
}

/** What the plan's days need of the list. */
export function planReviews(account: Owner, exam: Exam, today?: string): PlanReviews {
  const list = standing(account, exam, today);
  return { waiting: list.mistakes.map(({ last, step }) => ({ last, step })), dueThisMorning: dueMistakes(list.morning, list.today).length };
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
