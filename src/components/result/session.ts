import type { CheckResult } from "@/components/question/types";

export type CheckItem<Q> = { question: Q; selected: string[]; dontKnow: boolean; correct: boolean; result: CheckResult };
export type FinishedCheck<Q> = { sessionId: string; items: CheckItem<Q>[]; previousScore?: number };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** The card renders all of this, so all of it is checked. */
const isResult = (value: unknown): value is CheckResult =>
  isObject(value) &&
  typeof value.correct === "boolean" &&
  Array.isArray(value.correctOptionIds) &&
  typeof value.verdict === "string" &&
  isObject(value.reasons) &&
  isObject(value.source) &&
  typeof value.source.url === "string" &&
  isObject(value.guide) &&
  typeof value.guide.href === "string";

/**
 * A finished check from the local mirror or the server, in check order. Stored data is untrusted: anything
 * malformed, unfinished, from another exam or naming a question this page doesn't know is null.
 */
export function parseFinishedSession<Q extends { id: string }>(data: unknown, exam: string, questions: Q[]): FinishedCheck<Q> | null {
  if (!isObject(data) || data.exam !== exam || data.status !== "finished") return null;
  if (typeof data.id !== "string" || !/^[\w-]{1,120}$/.test(data.id)) return null;
  if (!Array.isArray(data.order) || data.order.length !== 10 || !isObject(data.answers)) return null;
  const answers = data.answers;
  const items: CheckItem<Q>[] = [];
  for (const id of data.order) {
    const question = questions.find((candidate) => candidate.id === id);
    const answer = answers[String(id)];
    if (!question || !isObject(answer)) return null;
    const { selected, dontKnow, correct, result } = answer;
    if (!Array.isArray(selected) || typeof dontKnow !== "boolean" || typeof correct !== "boolean" || !isResult(result)) return null;
    items.push({ question, selected: selected.filter((s) => typeof s === "string"), dontKnow, correct, result });
  }
  const previous = data.previousScore;
  return {
    sessionId: data.id,
    items,
    ...(Number.isInteger(previous) && (previous as number) >= 0 && (previous as number) <= 10 ? { previousScore: previous as number } : {}),
  };
}
