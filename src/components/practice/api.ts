import { noteFailure, serverError } from "@/components/offline/connection";
import type { CheckResult } from "@/components/question/types";
import type { PracticeAnswer, PracticeQuestion, PracticeSession, Progress } from "./types";

const TIMEOUT_MS = 10_000;

/** Throws on a network error, a timeout or any non-2xx, so callers can show "Try again". */
async function call<T>(set: string, path: string, init: RequestInit = {}): Promise<T> {
  const url = `/api/practice/${encodeURIComponent(set)}${path}`;
  const response = await fetch(url, {
    cache: "no-store",
    headers: init.body ? { "content-type": "application/json" } : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...init,
  }).catch((error: unknown) => {
    noteFailure(error);
    throw error;
  });
  if (!response.ok) throw serverError(url, response.status);
  return response.json() as Promise<T>;
}

export const getSession = (set: string) => call<PracticeSession>(set, "");

export async function getQuestion(set: string, n: number) {
  const found = await call<PracticeQuestion>(set, `/question/${n}`);
  if (!Array.isArray(found?.question?.options)) throw new Error("Question had an unexpected shape");
  return found;
}

/** The result, and the choice the server kept: the first one it got counts. */
export async function postAnswer(set: string, answer: PracticeAnswer) {
  const result = await call<CheckResult & { selected: string[] }>(set, "/answer", { method: "POST", body: JSON.stringify(answer) });
  if (!Array.isArray(result?.correctOptionIds) || !Array.isArray(result.selected) || typeof result.verdict !== "string") {
    throw new Error("Check returned an unexpected shape");
  }
  return result;
}

/** `isLeaving`: the page is going away, and the browser finishes the request without it. */
export const saveProgress = (set: string, changes: Progress, isLeaving = false) =>
  call<{ ok: true }>(set, "/progress", { method: "PUT", body: JSON.stringify(changes), ...(isLeaving ? { keepalive: true, signal: undefined } : {}) });

export const finishSet = (set: string) => call<{ doneUrl: string }>(set, "/finish", { method: "POST" });
