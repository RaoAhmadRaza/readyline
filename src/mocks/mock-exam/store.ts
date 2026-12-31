// The sample mock server: attempts in memory, behind the calls a database would answer. Server only.
import "server-only";
import { randomUUID } from "node:crypto";
import type { MockChange, MockSession } from "@/components/mock-exam/types";
import { isValidAnswer } from "@/components/question/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import { mockItems, SAMPLE } from "./bank";
import { answerKey, applyChanges, markAll, mockLengthMs, serve, totals, type ExtraTime, type MockItem, type Progress, type Saved, type ServedQuestion } from "./logic";

export type MockAttempt = Progress & {
  id: string;
  accountId: string;
  exam: string;
  number: number;
  startedAt: number;
  endsAt: number;
  served: ServedQuestion[];
  current: number;
  /** Set once. Screen 26 reads it; no route returns it before then. */
  result?: ReturnType<typeof totals>;
  /** Set with the result. A mock that is sent late still ended with its clock. */
  finishedAt?: number;
};

// ponytail: one process's memory, lost on restart. Swap for Supabase tables behind these functions.
type Store = { attempts: Map<string, MockAttempt>; samples: Map<string, string> };
const globalStore = globalThis as typeof globalThis & { __rlMockExams?: Store };
// Route handlers can be bundled separately; one object on globalThis keeps them on the same data.
const store = (globalStore.__rlMockExams ??= { attempts: new Map(), samples: new Map() });

export const hasSample = () => process.env.NODE_ENV !== "production";

/** A right or a wrong answer to one sample question, with the ids this attempt uses. */
export function sampleAnswer(item: MockItem, served: ServedQuestion, isRight: boolean) {
  const right = answerKey(item, served).correctOptionIds;
  if (isRight) return right;
  return served.question.options.map(({ id }) => id).filter((id) => !right.includes(id)).slice(0, item.choose ?? 1);
}

export type SampleOptions = { secondsLeft?: number; blank?: readonly number[]; flagged?: readonly number[] };

/** A fresh sample: 21:40 left, question 23 open, 57 answered. It takes the place of any mock 2 this account has. */
export function newSample(accountId: string, options: SampleOptions = {}): MockAttempt {
  const { secondsLeft = SAMPLE.secondsLeft, blank = SAMPLE.blank, flagged = SAMPLE.flagged } = options;
  const id = randomUUID();
  const items = mockItems();
  const served = serve(items, id);
  const endsAt = Date.now() + secondsLeft * 1000;
  const at = endsAt - mockLengthMs(); // answered at the start: any change the learner makes is newer
  const answers: Progress["answers"] = {};
  for (const [index, item] of items.entries()) {
    if (blank.includes(item.n)) continue;
    answers[item.n] = { value: sampleAnswer(item, served[index], !SAMPLE.wrong.includes(item.n)), at };
  }
  const flags = Object.fromEntries(flagged.map((n) => [n, { value: true, at }]));
  const attempt: MockAttempt = { id, accountId, exam: SAMPLE.exam, number: SAMPLE.number, startedAt: at, endsAt, served, current: SAMPLE.current, answers, flags };

  for (const old of attemptsOf(accountId)) if (old.exam === SAMPLE.exam && old.number === SAMPLE.number) store.attempts.delete(old.id);
  store.samples.set(accountId, id);
  store.attempts.set(id, attempt);
  return attempt;
}

/** This account's attempts, the newest first. There is one for each exam and number. */
export const attemptsOf = (accountId: string) =>
  [...store.attempts.values()].filter((attempt) => attempt.accountId === accountId).toSorted((a, b) => b.startedAt - a.startedAt);

export type StartResult = { attempt: MockAttempt; isNew: boolean } | { refused: "changed" };

/**
 * Starts mock `number`, or returns it when it is already open. `next` is the only number that may start. There is no
 * `await` in here, so two requests can't both start one; with a database, a unique key on account, exam and number does
 * that, together with one open attempt for each account.
 */
export function startMock(accountId: string, exam: string, number: number, next: number, extraTime: ExtraTime = 0): StartResult {
  const open = attemptsOf(accountId).find(({ result }) => !result);
  if (open && open.exam === exam && open.number === number) return { attempt: open, isNew: false };
  if (open || number !== next || number > QUESTION_BANK.mocks) return { refused: "changed" };
  const id = randomUUID();
  const startedAt = Date.now();
  // ponytail: one draft set of 60, so every mock serves it with its options in another order. Give each number its own.
  const served = serve(mockItems(exam), id);
  const attempt: MockAttempt = { id, accountId, exam, number, startedAt, endsAt: startedAt + mockLengthMs(extraTime), served, current: 1, answers: {}, flags: {} };
  store.attempts.set(id, attempt);
  return { attempt, isNew: true };
}

/** This account's attempt, or null: one that doesn't exist and one that belongs to someone else look the same. */
export function getAttempt(id: string, accountId: string): MockAttempt | null {
  if (id === "sample") return hasSample() ? (store.attempts.get(store.samples.get(accountId) ?? "") ?? newSample(accountId)) : null;
  const attempt = store.attempts.get(id);
  return attempt?.accountId === accountId ? attempt : null;
}

/** The account was deleted: its mocks and results go with it. */
export function forgetAttempts(accountId: string) {
  for (const [id, attempt] of store.attempts) if (attempt.accountId === accountId) store.attempts.delete(id);
  store.samples.delete(accountId);
}

/** The attempt this account started and hasn't finished, running or out of time. The home screen leads back to it. */
export const unfinishedAttempt = (accountId: string, exam: string) =>
  [...store.attempts.values()].find((attempt) => attempt.accountId === accountId && attempt.exam === exam && !attempt.result) ?? null;

export const resultUrlOf = ({ exam, id }: MockAttempt) => `/exams/${exam}/mocks/${id}/result`;

export const statusOf = (attempt: MockAttempt, now = Date.now()) => (attempt.result ? "finished" : now >= attempt.endsAt ? "timeUp" : "running");

/** The question with this code in the account's own mocks, running or finished, once for each mock. Only what the browser already had. */
export const ownQuestionsByRef = (accountId: string, ref: string) =>
  attemptsOf(accountId).flatMap((attempt) => attempt.served).map(({ question }) => question).filter((question) => question.ref === ref);

/** What the browser may know about the attempt. */
export function toSession(attempt: MockAttempt): MockSession {
  const now = Date.now();
  const status = statusOf(attempt, now);
  return {
    id: attempt.id,
    exam: attempt.exam,
    number: attempt.number,
    status,
    now,
    endsAt: attempt.endsAt,
    needs: attempt.served.map(({ question }) => question.choose ?? 1),
    answers: Object.fromEntries(Object.entries(attempt.answers).map(([n, { value }]) => [n, value])),
    flagged: Object.entries(attempt.flags).flatMap(([n, { value }]) => (value ? [Number(n)] : [])),
    current: attempt.current,
    ...(status === "finished" ? { resultUrl: resultUrlOf(attempt) } : {}),
  };
}

/** Nothing is accepted once the mock is finished. */
export function saveChanges(id: string, changes: readonly MockChange[], current?: number) {
  const attempt = store.attempts.get(id);
  if (!attempt || attempt.result) return;
  store.attempts.set(id, { ...attempt, ...applyChanges(attempt, changes, attempt.endsAt, Date.now()), current: current ?? attempt.current });
}

/** Scores the mock. Safe to repeat: the first result stays. */
export function finishAttempt(id: string) {
  const attempt = store.attempts.get(id);
  if (!attempt || attempt.result) return;
  // A half-finished "Choose two" is blank, and blank is wrong.
  const complete = Object.fromEntries(
    Object.entries<Saved<string[]>>(attempt.answers).filter(([n, { value }]) => isValidAnswer(value, attempt.served[Number(n) - 1].question)),
  );
  store.attempts.set(id, { ...attempt, result: totals(markAll(mockItems(attempt.exam), attempt.served, complete)), finishedAt: Math.min(Date.now(), attempt.endsAt) });
}
