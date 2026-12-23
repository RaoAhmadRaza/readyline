import { serverError } from "@/components/offline/connection";
import type { CheckResult } from "./types";

/** POST /api/questions/{id}/check. Throws when offline or on any non-2xx, so the card can offer "Try again". */
export async function postCheck(questionId: string, selected: string[], dontKnow: boolean): Promise<CheckResult> {
  const url = `/api/questions/${encodeURIComponent(questionId)}/check`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ selected, dontKnow }),
  });
  if (!response.ok) throw serverError(url, response.status);
  const result: CheckResult = await response.json();
  if (!Array.isArray(result?.correctOptionIds) || typeof result.verdict !== "string") {
    throw new Error("Check returned an unexpected shape");
  }
  return result;
}
