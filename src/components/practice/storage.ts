// This device's copy of what the server hasn't confirmed, so closing the page loses nothing. Never question text or answers to come.
import type { PracticeAnswer, Progress } from "./types";

export type LocalCopy = {
  unsent: Progress;
  /** An answer being checked. */
  check?: PracticeAnswer;
};

const keyOf = (set: string) => `rl:practice:${set}`;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export function readCopy(set: string): LocalCopy {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyOf(set)) ?? "null");
    if (!isObject(saved)) return { unsent: {} };
    const { unsent, check } = saved;
    const isCheck = isObject(check) && typeof check.n === "number" && Array.isArray(check.selected) && typeof check.dontKnow === "boolean";
    return { unsent: isObject(unsent) ? unsent : {}, ...(isCheck ? { check: check as PracticeAnswer } : {}) };
  } catch {
    return { unsent: {} }; // blocked or damaged: the server's copy is enough
  }
}

export function writeCopy(set: string, change: Partial<LocalCopy>) {
  try {
    localStorage.setItem(keyOf(set), JSON.stringify({ ...readCopy(set), ...change }));
  } catch {
    // Storage blocked: the changes stay in memory and go to the server.
  }
}

export function removeCopy(set: string) {
  try {
    localStorage.removeItem(keyOf(set));
  } catch {}
}
