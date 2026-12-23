import { noteFailure, serverError } from "@/components/offline/connection";
import type { CheckResult, QuestionPublic } from "@/components/question/types";
import type { CheckSession, FinishResponse, PendingAnswer } from "./types";

const TIMEOUT_MS = 10_000;

/** Throws on a network error, a timeout or any non-2xx, so callers can show "Try again". */
async function call<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error: unknown) => {
    noteFailure(error);
    throw error;
  });
  if (!response.ok) throw serverError(url, response.status);
  return response.json() as Promise<T>;
}

const base = (sessionId: string) => `/api/check/${encodeURIComponent(sessionId)}`;

export function startCheck(exam: string, mode: "resume" | "retake" | "restart", guestId: string | null) {
  return call<CheckSession>("/api/check/start", { exam, guestId, retake: mode === "retake", restart: mode === "restart" });
}

export const getSession = (sessionId: string) => call<CheckSession>(base(sessionId));

export async function getQuestion(sessionId: string, index: number): Promise<QuestionPublic> {
  const question = await call<QuestionPublic>(`${base(sessionId)}/question/${index}`);
  if (typeof question?.id !== "string" || !Array.isArray(question.options)) throw new Error("Question had an unexpected shape");
  return question;
}

export async function postAnswer(sessionId: string, body: PendingAnswer) {
  const result = await call<CheckResult & { selected: string[] }>(`${base(sessionId)}/answer`, body);
  if (!Array.isArray(result?.correctOptionIds) || !Array.isArray(result.selected) || typeof result.verdict !== "string") throw new Error("Check returned an unexpected shape");
  return result;
}

export const finishCheck = (sessionId: string) => call<FinishResponse>(`${base(sessionId)}/finish`, {});
