// Pure server rules for a mock: what counts, what the browser may see, and the totals. No server-only import, so
// node:test can load it.
import type { MockChange, MockQuestion } from "@/components/mock-exam/types";
import { PLAN } from "@/config/plan";
import { answerSlots, arrangeOptions, seededRandom } from "@/mocks/check/logic";
import { score, type AnswerKey } from "@/mocks/verdict";

export type MockSection = "Application development" | "Data management" | "Setup" | "Work with a B2C site";

export type MockItem = {
  /** Its place in the mock, from 1. */
  n: number;
  ref: string;
  section: MockSection;
  text: string;
  code?: MockQuestion["code"];
  /** N for "Choose N". */
  choose?: number;
  options: { text: string; isCode?: true; reason: string; correct?: true }[];
  /** Shown exactly in the order written: the question in the approved images. */
  keepsOrder?: true;
  /** Not yet checked by a subject expert. Must not ship. */
  draft: true;
};

/** A question as one attempt sees it. `bank[i]` is the place in the bank item of the i-th option shown. */
export type ServedQuestion = { question: MockQuestion; bank: number[] };

/** What was saved for one question, and when the learner did it. */
export type Saved<T> = { value: T; at: number };

export type Progress = {
  answers: Record<number, Saved<string[]>>;
  flags: Record<number, Saved<boolean>>;
};

/** Extra time from the learner's account, in percent. The values are a proposal in screen 23. */
export type ExtraTime = 0 | 25 | 50;

export const mockLengthMs = (extraTime: ExtraTime = 0) => PLAN.mockMinutes * 60_000 * (1 + extraTime / 100);

/** To be confirmed by the lead: answers given before the end count, even if they arrive after it. */
export const countsForScore = (change: Pick<MockChange, "at">, endsAt: number) => change.at <= endsAt;

/**
 * The questions as one attempt sees them. Option ids come from the shown position ("o1", "o2"…): ids written in the
 * bank would give the answer away. The same attempt always gets the same order.
 */
export function serve(items: readonly MockItem[], attemptId: string): ServedQuestion[] {
  const slots = answerSlots(seededRandom(`${attemptId}:slots`), items.length);
  return items.map((item, index) => {
    const places = item.options.map((option, place) => ({ id: String(place), text: option.text }));
    const right = item.options.flatMap((option, place) => (option.correct ? [String(place)] : []));
    const shown = item.keepsOrder ? places : arrangeOptions(places, right, slots[index], seededRandom(`${attemptId}:${item.n}`));
    const bank = shown.map(({ id }) => Number(id));
    return { question: toPublic(item, bank), bank };
  });
}

/** Lists every field the browser may have. Never copy the bank item and delete from it. */
function toPublic(item: MockItem, bank: number[]): MockQuestion {
  return {
    id: `mock-q${item.n}`,
    ref: item.ref,
    version: "1",
    text: item.text,
    ...(item.code ? { code: item.code } : {}),
    mode: item.choose ? "multi" : "single",
    ...(item.choose ? { choose: item.choose } : {}),
    options: bank.map((place, i) => ({
      id: `o${i + 1}`,
      text: item.options[place].text,
      ...(item.options[place].isCode ? { isCode: true } : {}),
    })),
  };
}

const NO_SOURCE = { title: "Not chosen yet (draft)", url: "#", checkedAt: "not yet (draft)" };

/** Everything the server knows about the question, with the ids this attempt uses. */
export function answerKey(item: MockItem, { question, bank }: ServedQuestion): AnswerKey {
  return {
    correctOptionIds: question.options.filter((_, i) => item.options[bank[i]].correct).map(({ id }) => id),
    reasons: Object.fromEntries(question.options.map(({ id }, i) => [id, item.options[bank[i]].reason])),
    source: NO_SOURCE,
    guide: { title: item.section, href: "#" },
  };
}

/** Blank answers count as wrong. */
export function markAll(items: readonly MockItem[], served: readonly ServedQuestion[], answers: Progress["answers"]) {
  return items.map((item, index) => ({
    n: item.n,
    section: item.section,
    isRight: score({ ...served[index].question, section: "" }, answerKey(item, served[index]), {
      selected: answers[item.n]?.value ?? [],
      dontKnow: false,
    }).correct,
  }));
}

export function totals(marks: { section: MockSection; isRight: boolean }[]) {
  const sections: Partial<Record<MockSection, { right: number; of: number }>> = {};
  for (const { section, isRight } of marks) {
    const soFar = sections[section] ?? { right: 0, of: 0 };
    sections[section] = { right: soFar.right + Number(isRight), of: soFar.of + 1 };
  }
  return { right: marks.filter(({ isRight }) => isRight).length, sections };
}

/** Keeps the newer of two changes to the same thing. One made after the end never counts; a clock that runs fast is cut back to ours. */
export function applyChanges(progress: Progress, changes: readonly MockChange[], endsAt: number, now: number): Progress {
  const answers = { ...progress.answers };
  const flags = { ...progress.flags };
  for (const change of changes) {
    const at = Math.min(change.at, now);
    if (!countsForScore({ at }, endsAt)) continue;
    const { n, selected, isFlagged } = change;
    if (selected !== undefined && (answers[n]?.at ?? 0) <= at) answers[n] = { value: selected, at };
    if (isFlagged !== undefined && (flags[n]?.at ?? 0) <= at) flags[n] = { value: isFlagged, at };
  }
  return { answers, flags };
}

const MAX_CHANGES = 60;

const isNumberOf = (value: unknown, count: number): value is number => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= count;

function isChoice(value: unknown, { mode, choose, options }: MockQuestion): value is string[] {
  if (!Array.isArray(value) || new Set(value).size !== value.length) return false;
  if (value.length > (mode === "single" ? 1 : (choose ?? options.length))) return false;
  return value.every((id) => options.some((option) => option.id === id));
}

/** The changes in a request, or null when the page could not have sent them. */
export function parseChanges(input: unknown, served: readonly ServedQuestion[]): MockChange[] | null {
  if (!Array.isArray(input) || input.length > MAX_CHANGES) return null;
  const changes: MockChange[] = [];
  for (const entry of input as Record<string, unknown>[]) {
    if (typeof entry !== "object" || entry === null) return null;
    const { n, selected, isFlagged, at } = entry;
    if (!isNumberOf(n, served.length) || typeof at !== "number" || !Number.isFinite(at)) return null;
    if (selected !== undefined && !isChoice(selected, served[n - 1].question)) return null;
    if (isFlagged !== undefined && typeof isFlagged !== "boolean") return null;
    changes.push({ n, at, ...(selected !== undefined ? { selected: selected as string[] } : {}), ...(isFlagged !== undefined ? { isFlagged } : {}) });
  }
  return changes;
}

export const parseCurrent = (input: unknown, count: number) => (isNumberOf(input, count) ? input : null);
