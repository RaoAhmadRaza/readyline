// Pure rules for the mock's page. No value imports from React, so node:test can load it.
import { isValidAnswer } from "@/components/question/logic";
import type { MockChange } from "./types";

/** "105:00", "21:40", "00:09": minutes and seconds, never hours. */
export function clockText(seconds: number) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

/** What a screen reader hears: "21 minutes 40 seconds left". */
export function spokenClock(seconds: number) {
  const part = (value: number, unit: string) => `${value} ${unit}${value === 1 ? "" : "s"}`;
  return `${part(Math.floor(seconds / 60), "minute")} ${part(seconds % 60, "second")} left`;
}

export const secondsLeft = (endsAt: number, now: number) => Math.max(0, Math.ceil((endsAt - now) / 1000));

const NOTICE_MINUTES = [30, 5] as const;
export type NoticeMinutes = (typeof NOTICE_MINUTES)[number];

/** Each notice shows for one minute: from 30:00 to 29:01, and from 5:00 to 4:01. */
export const noticeAt = (seconds: number): NoticeMinutes | null =>
  NOTICE_MINUTES.find((minutes) => seconds <= minutes * 60 && seconds > (minutes - 1) * 60) ?? null;

/** One of two chosen is still blank, so the learner is warned. */
export const isAnswered = (selected: string[] | undefined, needs: number) =>
  selected !== undefined && isValidAnswer(selected, needs === 1 ? { mode: "single" } : { mode: "multi", choose: needs });

export function answeredSet(needs: readonly number[], answers: Record<number, string[]>): ReadonlySet<number> {
  return new Set(needs.flatMap((count, i) => (isAnswered(answers[i + 1], count) ? [i + 1] : [])));
}

export const blankOnes = (total: number, answered: ReadonlySet<number>) =>
  Array.from({ length: total }, (_, i) => i + 1).filter((n) => !answered.has(n));

/** "You have 3 blank and 5 flagged questions." */
export function reviewTitle(total: number, blank: number, flagged: number) {
  if (blank === 0 && flagged === 0) return `All ${total} answered.`;
  const noun = (count: number) => (count === 1 ? "question" : "questions");
  if (blank === 0) return `You have ${flagged} flagged ${noun(flagged)}.`;
  if (flagged === 0) return `You have ${blank} blank ${noun(blank)}.`;
  return `You have ${blank} blank and ${flagged} flagged ${noun(flagged)}.`;
}

/** "Question 33, blank, flagged" */
export const squareLabel = (n: number, isDone: boolean, isFlagged: boolean) =>
  `Question ${n}, ${isDone ? "answered" : "blank"}${isFlagged ? ", flagged" : ""}`;

/** One entry per question and kind of change; the newest wins. */
export function withChange(changes: readonly MockChange[], next: MockChange): MockChange[] {
  const isSame = (change: MockChange) => change.n === next.n && ("selected" in change) === ("selected" in next);
  return [...changes.filter((change) => !isSame(change)), next];
}

/** The learner's unsent changes on top of what the server knows. */
export function overlay(answers: Record<number, string[]>, flagged: readonly number[], changes: readonly MockChange[]) {
  const nextAnswers = { ...answers };
  const nextFlagged = new Set(flagged);
  for (const { n, selected, isFlagged } of changes) {
    if (selected) nextAnswers[n] = selected;
    if (isFlagged === true) nextFlagged.add(n);
    if (isFlagged === false) nextFlagged.delete(n);
  }
  return { answers: nextAnswers, flagged: [...nextFlagged].sort((a, b) => a - b) };
}

const BLOCK = 10;

/** The next questions to fetch: the one on screen with its neighbours, then blocks of ten, nearest first. */
export function nextToLoad(total: number, current: number, has: (n: number) => boolean): { from: number; count: number } | null {
  if (!has(current)) {
    const from = Math.max(1, Math.min(current - 2, total - 4));
    return { from, count: Math.min(5, total) };
  }
  const missing = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !has(n));
  if (missing.length === 0) return null;
  const nearest = missing.reduce((best, n) => (Math.abs(n - current) < Math.abs(best - current) ? n : best));
  const from = Math.floor((nearest - 1) / BLOCK) * BLOCK + 1;
  return { from, count: Math.min(BLOCK, total - from + 1) };
}

/** 5 s, 10 s, 20 s … up to a minute. */
export const retryDelay = (failures: number) => Math.min(5_000 * 2 ** Math.max(0, failures - 1), 60_000);
