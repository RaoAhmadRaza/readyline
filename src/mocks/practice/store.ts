// The sample practice server: sets in memory, behind the calls a database would answer. Server only.
import "server-only";
import type { PracticeAnswer, PracticeQuestion, PracticeSession, PracticeStyle, Progress } from "@/components/practice/types";
import type { CheckResult } from "@/components/question/types";
import { QUESTION_BANK } from "@/config/questionBank";
import { REVIEWS } from "@/config/reviews";
import { addScores, type SectionScore } from "@/lib/strength";
import { score } from "@/mocks/verdict";
import { practiceItems, type PracticeItem } from "./bank";

type Given = Omit<PracticeAnswer, "n">;

export type PracticeSet = {
  id: string;
  exam: string;
  style: PracticeStyle;
  name: string;
  isMixed: boolean;
  items: PracticeItem[];
  /** Days since each question was missed, for reviews. */
  reviewDays?: number[];
  /** What the learner had practised in this section before the set. */
  earlier?: SectionScore;
  /** UTC date the learner started it on screen 18. Samples have none. */
  startedOn?: string;
  /** When the learner could see how each question went: after its check, or in exam style at the end of the set. */
  markedAt?: Record<number, number>;
  current: number;
  given: Record<number, Given>;
  flagged: Set<number>;
  isFinished: boolean;
  /** Its answers already count in the learner's reviews (screen 21). */
  isCounted?: true;
  /** It is over, and My plan (22) has been told. */
  isPlanSeen?: true;
};

// ponytail: one process's memory, lost on restart. Swap for Supabase tables behind these functions.
/** `saved`: by account, question id → ISO time it was saved. */
type Store = { sets: Map<string, PracticeSet>; saved: Map<string, Map<string, string>> };
const globalStore = globalThis as typeof globalThis & { __rlPractice?: Store };
// Route handlers can be bundled separately; one object on globalThis keeps them on the same data.
const store: Store = (globalStore.__rlPractice ??= { sets: new Map(), saved: new Map() });

const EXAM = "b2c-commerce-developer";
const SET_SIZE = 20;
const REVIEW_SIZE = 6;
/** The sample opens on the cartridge path question. */
const OPENS_AT = 7;

/** The four samples in turn, with the first one at `start`. */
const itemsFor = (total: number, start: number) =>
  Array.from({ length: total }, (_, i) => practiceItems[(((i + 1 - start) % practiceItems.length) + practiceItems.length) % practiceItems.length]);

const isRight = ({ question, key }: PracticeItem, given: Given) => score(question, key, given).correct;
const rightAnswer = ({ key }: PracticeItem): Given => ({ selected: key.correctOptionIds, dontKnow: false });

function sampleSet(id: string, kind: string): PracticeSet {
  const isReview = kind === "review";
  const total = isReview ? REVIEW_SIZE : SET_SIZE;
  const current = isReview ? 3 : OPENS_AT;
  const items = itemsFor(total, current);
  const before = Object.fromEntries(items.slice(0, current - 1).map((item, i) => [i + 1, rightAnswer(item)]));
  return {
    id,
    exam: EXAM,
    style: kind === "exam" ? "exam" : "practice",
    name: isReview ? "Reviews" : kind === "mixed" ? "All sections" : items[0].question.section!,
    isMixed: isReview || kind === "mixed",
    items,
    // Question 3, where it opens, is the "3 days later" one.
    ...(isReview ? { reviewDays: items.map((_, i) => REVIEWS.intervals[(i + 2) % REVIEWS.intervals.length]) } : {}),
    current,
    given: before,
    flagged: new Set(),
    isFinished: false,
  };
}

// ---- Finished sets, for screen 20. The questions are the same four samples, shown here as Setup. ----

/** With mock 1 that is 25 of 44, 57%. After 14 of 20 it is 39 of 64, 61%. */
const EARLIER_SETUP: SectionScore = { right: 21, of: 37 };
/** Four on cartridge paths, two on controllers. The last one was "I don't know", or left blank in exam style. */
const SIX_WRONG = [1, 3, 7, 10, 13, 16];

type DoneSample = { wrong: number[]; style?: PracticeStyle; total?: number; earlier?: SectionScore; isReview?: boolean };
const DONE_SAMPLES: Record<string, DoneSample> = {
  done: { wrong: SIX_WRONG, earlier: EARLIER_SETUP },
  "done-right": { wrong: [], earlier: EARLIER_SETUP },
  "done-spread": { wrong: [1, 2], earlier: EARLIER_SETUP },
  "done-drop": { wrong: [...SIX_WRONG, 4, 5, 6, 8, 9], earlier: EARLIER_SETUP },
  "done-exam": { wrong: SIX_WRONG, earlier: EARLIER_SETUP, style: "exam" },
  "done-few": { wrong: [2], total: 5 },
  "done-review": { wrong: [1, 4], isReview: true },
  "done-slow": { wrong: SIX_WRONG, earlier: EARLIER_SETUP },
  "done-failed": { wrong: SIX_WRONG, earlier: EARLIER_SETUP },
};

function wrongAnswer({ question, key }: PracticeItem): Given {
  const others = question.options.filter(({ id }) => !key.correctOptionIds.includes(id));
  return { selected: others.slice(0, question.choose ?? 1).map(({ id }) => id), dontKnow: false };
}

function doneSet(id: string, { wrong, style = "practice", total = SET_SIZE, earlier, isReview = false }: DoneSample): PracticeSet {
  const size = isReview ? REVIEW_SIZE : total;
  const items = itemsFor(size, 1);
  const given = Object.fromEntries(items.map((item, i): [number, Given] => [i + 1, wrong.includes(i + 1) ? wrongAnswer(item) : rightAnswer(item)]));
  const last = SIX_WRONG.at(-1)!;
  if (wrong.includes(last)) given[last] = { selected: [], dontKnow: style === "practice" };
  return {
    id,
    exam: EXAM,
    style,
    name: isReview ? "Reviews" : "Setup",
    isMixed: isReview,
    items,
    ...(isReview ? { reviewDays: items.map((_, i) => REVIEWS.intervals[i % REVIEWS.intervals.length]) } : {}),
    earlier,
    current: size,
    given,
    flagged: new Set(wrong.slice(0, 2)),
    isFinished: true,
  };
}

/**
 * "sample", "sample-exam", "sample-mixed" or "sample-review", and the finished ones: "sample-done", "sample-done-right"…
 * A number at the end ("sample-2") is a fresh copy.
 */
const SAMPLE = /^sample(?:-(exam|mixed|review|done(?:-[a-z]+)?))?(?:-\d{1,6})?$/;

export const hasSample = () => process.env.NODE_ENV !== "production";

export type NewSet = Pick<PracticeSet, "exam" | "name" | "isMixed" | "style"> & { size: number };

/** The four samples are B2C questions, and drafts: only that exam, and only on a development server. */
export const hasQuestions = (exam: string) => hasSample() && exam === EXAM;
export const todayUtc = () => new Date().toISOString().slice(0, 10);

/** A set the learner started on screen 18. */
export function newSet(accountId: string, { size, ...choice }: NewSet): PracticeSet {
  const set: PracticeSet = { ...choice, id: `set-${crypto.randomUUID()}`, items: itemsFor(size, 1), current: 1, given: {}, flagged: new Set(), isFinished: false, startedOn: todayUtc() };
  store.sets.set(`${accountId}/${set.id}`, set);
  return set;
}

/** This account's sets, oldest first. */
export const setsOf = (accountId: string) => [...store.sets].filter(([key]) => key.startsWith(`${accountId}/`)).map(([, set]) => set);

/** This account's set, or null: one that doesn't exist and one that belongs to someone else look the same. */
export function getSet(id: string, accountId: string): PracticeSet | null {
  const key = `${accountId}/${id}`;
  const existing = store.sets.get(key);
  if (existing) return existing;
  const match = hasSample() ? SAMPLE.exec(id) : null;
  if (!match) return null;
  const kind = match[1] ?? "practice";
  const isDone = Object.hasOwn(DONE_SAMPLES, kind);
  if (kind.startsWith("done") && !isDone) return null;
  const set = isDone ? doneSet(id, DONE_SAMPLES[kind]) : sampleSet(id, kind);
  store.sets.set(key, set);
  return set;
}

export const savedOf = (accountId: string) => {
  const saved = store.saved.get(accountId) ?? new Map<string, string>();
  store.saved.set(accountId, saved);
  return saved;
};

export const addSet = (accountId: string, set: PracticeSet) => void store.sets.set(`${accountId}/${set.id}`, set);

/** This learner has already seen the answer to this question in practice. */
export const hasChecked = (accountId: string, questionId: string) =>
  [...store.sets].some(
    ([key, set]) =>
      key.startsWith(`${accountId}/`) &&
      set.items.some(({ question }, i) => question.id === questionId && (set.isFinished || (set.style === "practice" && set.given[i + 1]))),
  );

/** The account was deleted: its sets and saved questions go with it. */
export function forgetPractice(accountId: string) {
  for (const key of store.sets.keys()) if (key.startsWith(`${accountId}/`)) store.sets.delete(key);
  store.saved.delete(accountId);
}

export const doneUrlOf = ({ exam, id }: PracticeSet) => `/exams/${exam}/practice/${id}/done`;

const isInSet = (set: PracticeSet, n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= set.items.length;

const BLANK: Given = { selected: [], dontKnow: true };

/** The answer to one question, with what practice adds: when a miss comes back. */
export function resultFor(set: PracticeSet, n: number): CheckResult {
  const { question, key } = set.items[n - 1];
  const given = set.given[n];
  const result = score(question, key, given?.selected.length ? given : BLANK);
  return result.correct ? result : { ...result, comesBackInDays: REVIEWS.wrongResetsTo };
}

export function toSession(set: PracticeSet, accountId: string): PracticeSession {
  const given = set.given[set.current];
  return {
    id: set.id,
    exam: set.exam,
    style: set.style,
    name: set.name,
    isMixed: set.isMixed,
    total: set.items.length,
    current: set.current,
    flagged: [...set.flagged].sort((a, b) => a - b),
    saved: [...savedOf(accountId).keys()],
    answers: set.style === "exam" ? Object.fromEntries(Object.entries(set.given).map(([n, { selected }]) => [n, selected])) : {},
    checked: set.style === "practice" && given ? { ...given, result: resultFor(set, set.current) } : null,
    ...(set.isFinished ? { doneUrl: doneUrlOf(set) } : {}),
  };
}

export function questionAt(set: PracticeSet, n: number): PracticeQuestion | null {
  if (!isInSet(set, n)) return null;
  const reviewDays = set.reviewDays?.[n - 1];
  return { question: set.items[n - 1].question, ...(reviewDays ? { reviewDays } : {}) };
}

const mark = (set: PracticeSet, n: number) => void ((set.markedAt ??= {})[n] ??= Date.now());

/** Practice style: marks one answer. If the question already has one, that one stays and comes back. */
export function answer(set: PracticeSet, { n, selected, dontKnow }: PracticeAnswer) {
  if (!set.isFinished) {
    set.given[n] ??= { selected, dontKnow };
    mark(set, n);
  }
  return { ...resultFor(set, n), selected: set.given[n].selected };
}

/** In practice the learner can't jump past a question that isn't checked. */
const furthest = (set: PracticeSet) => {
  if (set.style === "exam") return set.items.length;
  const open = set.items.findIndex((_, i) => !set.given[i + 1]);
  return open < 0 ? set.items.length : open + 1;
};

const entries = (value: unknown) => (typeof value === "object" && value !== null && !Array.isArray(value) ? Object.entries(value) : null);

/** The body of a save, checked. Null when it isn't something the page sends. */
export function parseProgress(set: PracticeSet, body: Record<string, unknown>): Progress | null {
  const { current, flags = {}, saves = {}, answers = {} } = body;
  if (current !== undefined && !isInSet(set, current)) return null;
  const [flagList, saveList, answerList] = [entries(flags), entries(saves), entries(answers)];
  if (!flagList || !saveList || !answerList) return null;
  if (!flagList.every(([n, value]) => isInSet(set, Number(n)) && typeof value === "boolean")) return null;
  if (!saveList.every(([id, value]) => set.items.some(({ question }) => question.id === id) && typeof value === "boolean")) return null;
  if (answerList.length > 0 && set.style !== "exam") return null;
  const isAnswer = ([n, value]: [string, unknown]) => {
    if (!isInSet(set, Number(n)) || !Array.isArray(value)) return false;
    const { options, choose = 1 } = set.items[Number(n) - 1].question;
    return value.length <= choose && new Set(value).size === value.length && value.every((id) => options.some((option) => option.id === id));
  };
  if (!answerList.every(isAnswer)) return null;
  return { current, flags, saves, answers } as Progress;
}

/** Nothing is accepted once the set is finished, except saving a question. */
export function saveProgress(set: PracticeSet, accountId: string, { current, flags = {}, saves = {}, answers = {} }: Progress) {
  const saved = savedOf(accountId);
  for (const [id, isSaved] of Object.entries(saves)) {
    if (isSaved) saved.set(id, new Date().toISOString());
    else saved.delete(id);
  }
  if (set.isFinished) return;
  for (const [n, isFlagged] of Object.entries(flags)) set.flagged[isFlagged ? "add" : "delete"](Number(n));
  for (const [n, selected] of Object.entries(answers)) set.given[Number(n)] = { selected, dontKnow: false };
  if (current !== undefined) set.current = Math.min(current, furthest(set));
}

/** Practice style, and every question is checked: nothing is left to give away. */
export const isAllChecked = (set: PracticeSet) => set.style === "practice" && set.items.every((_, i) => set.given[i + 1]);

export const isOver = (set: PracticeSet) => set.isFinished || isAllChecked(set);

/** New questions a free account has left today. */
export const freeLeftOf = (accountId: string, exam: string) =>
  Math.max(0, QUESTION_BANK.freePerDay - setsOf(accountId).reduce((sum, set) => sum + (set.exam === exam && set.startedOn === todayUtc() ? Object.keys(set.given).length : 0), 0));

/** The set the learner can go on with. Reviews wait on their own page. */
export const unfinishedSet = (accountId: string, exam: string) => setsOf(accountId).findLast((set) => set.exam === exam && !isOver(set) && !set.reviewDays) ?? null;

/** The section a question counts for. The samples can't be picked by section, so a set of one section goes by its name. */
export const sectionAt = (set: PracticeSet, n: number) => (set.isMixed || set.isCounted ? set.items[n - 1].question.section : undefined) ?? set.name;

/** The learner's own practice, from screen 18 or from their mistakes: no samples, and no reviews. */
const ownPractice = (accountId: string, exam: string) => setsOf(accountId).filter((set) => set.exam === exam && (set.startedOn || (set.isCounted && !set.reviewDays)));

export const hasPractised = (accountId: string, exam: string) => ownPractice(accountId, exam).some(({ given }) => Object.keys(given).length > 0);

/** Right answers in each section over all finished practice, `except` one set. */
export function practisedIn(accountId: string, exam: string, except?: PracticeSet): Record<string, SectionScore> {
  const scores: Record<string, SectionScore> = {};
  for (const set of ownPractice(accountId, exam).filter((one) => one !== except && isOver(one))) {
    set.items.forEach((_, i) => {
      const section = sectionAt(set, i + 1);
      scores[section] = addScores({ right: Number(resultFor(set, i + 1).correct), of: 1 }, scores[section]);
    });
  }
  return scores;
}

/** False while a practice question is still open. In exam style a blank is allowed, and wrong. */
export function finishSet(set: PracticeSet) {
  if (set.style === "practice" && !isAllChecked(set)) return false;
  set.isFinished = true;
  set.items.forEach((_, i) => mark(set, i + 1));
  return true;
}

/** Never returned before the set is finished. */
export const rightCount = (set: PracticeSet) => set.items.filter((item, i) => set.given[i + 1] && isRight(item, set.given[i + 1])).length;
