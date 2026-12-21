import type { CheckBody, CheckResult, QuestionPublic } from "@/components/question/types";

// A, B, C… as the card shows them (logic.ts letterOf). Inlined so node:test can load this file without the @/ alias.
const letterOf = (index: number) => String.fromCharCode(65 + index);

/** Everything the server knows about a question beyond what the page shows. `takeaway` ends the verdict line. */
export type AnswerKey = Omit<CheckResult, "correct" | "dontKnow" | "verdict"> & { takeaway?: string };

const listLetters = (letters: string[]) =>
  letters.length < 2 ? letters.join("") : `${letters.slice(0, -1).join(", ")} and ${letters.at(-1)}`;

/** Scores all-or-nothing and writes the verdict line, with letters in the order the learner saw. */
export function score(question: QuestionPublic, { takeaway, ...key }: AnswerKey, { selected, dontKnow }: CheckBody): CheckResult {
  const letters = question.options.flatMap((option, i) => (key.correctOptionIds.includes(option.id) ? [letterOf(i)] : []));
  const isCorrect =
    !dontKnow && selected.length === key.correctOptionIds.length && selected.every((id) => key.correctOptionIds.includes(id));
  const rightAnswer = letters.length > 1 ? `The right answers are ${listLetters(letters)}.` : `The right answer is ${letters[0]}.`;
  const needed = letters.length === 2 ? "are both needed" : "are all needed";
  const line = dontKnow
    ? rightAnswer
    : isCorrect
      ? letters.length > 1 ? `Correct. ${listLetters(letters)} ${needed}.` : "Correct."
      : `Not quite. ${rightAnswer}`;
  const verdict = takeaway ? `${line} ${takeaway}` : line;
  return { ...key, correct: isCorrect, dontKnow, verdict };
}

/** Rejects anything the card could not have sent. Returns an error message, or null when the body is fine. */
export function validateBody(question: QuestionPublic, body: unknown): string | null {
  if (typeof body !== "object" || body === null) return "Send { selected, dontKnow }.";
  const { selected, dontKnow } = body as Record<string, unknown>;
  if (typeof dontKnow !== "boolean") return "dontKnow must be true or false.";
  if (!Array.isArray(selected) || !selected.every((id) => typeof id === "string")) return "selected must be a list of option ids.";
  if (new Set(selected).size !== selected.length) return "selected has repeated ids.";
  if (!selected.every((id) => question.options.some((option) => option.id === id))) return "selected has an unknown option.";
  if (dontKnow) return null;
  const expected = question.mode === "single" ? 1 : question.choose;
  if (expected !== undefined ? selected.length !== expected : selected.length === 0) return "Wrong number of options selected.";
  return null;
}
