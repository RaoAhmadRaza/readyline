import { useCallback, useEffect, useState } from "react";
import { noteFailure, serverError } from "@/components/offline/connection";
import type { Quote } from "./types";

const TIMEOUT_MS = 10_000;
type Answer = { key: string; quote: Quote | null };

/**
 * The prices, tax and total for these exams in this country, always from the server. Answers are kept by what was asked,
 * so a slow one never shows for another country. "failed" waits for `retry`.
 */
export function useQuote(exams: readonly string[], country: string | null, first: Quote | null, hasFailedFirst: boolean) {
  const key = country && exams.length > 0 ? new URLSearchParams([...exams.map((exam) => ["exam", exam]), ["country", country]]).toString() : null;
  const [answer, setAnswer] = useState<Answer | null>(key && (first || hasFailedFirst) ? { key, quote: first } : null);
  const isAnswered = key !== null && answer?.key === key;

  useEffect(() => {
    if (key === null || isAnswered) return;
    let isCurrent = true;
    const url = `/api/checkout/quote?${key}`;
    fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => (response.ok ? (response.json() as Promise<Quote>) : Promise.reject(serverError(url, response.status))))
      .then((quote) => isCurrent && setAnswer({ key, quote }))
      .catch((error: unknown) => {
        if (!isCurrent) return;
        noteFailure(error);
        setAnswer({ key, quote: null });
      });
    return () => {
      isCurrent = false;
    };
  }, [key, isAnswered]);

  return {
    quote: isAnswered ? answer.quote : null,
    /** Still on screen, faded, while the next one is on its way. */
    last: answer?.quote ?? null,
    status: key === null ? "none" : !isAnswered ? "loading" : answer.quote ? "ready" : "failed",
    retry: useCallback(() => setAnswer(null), []),
    replace: useCallback((quote: Quote) => key && setAnswer({ key, quote }), [key]),
  } as const;
}
