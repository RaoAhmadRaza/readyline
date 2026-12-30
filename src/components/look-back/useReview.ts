"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { getSnapshot, noteFailure, ONLINE, onReconnect, serverError, subscribe } from "@/components/offline/connection";
import type { ReviewQuestion } from "./types";

const TIMEOUT_MS = 10_000;

async function fetchQuestion(attempt: string, n: number): Promise<ReviewQuestion> {
  const url = `/api/mocks/${encodeURIComponent(attempt)}/review/${n}`;
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw serverError(url, response.status);
  return response.json();
}

/**
 * The question on screen, then the next one ahead of time. Each is kept in memory, so what was opened still shows without
 * a connection. They are kept by number: a slow answer can never take the place of a newer question.
 */
export function useReview(attempt: string, first: ReviewQuestion | null, current: number | null, next: number | null) {
  const [loaded, setLoaded] = useState<ReadonlyMap<number, ReviewQuestion>>(() => new Map(first ? [[first.n, first]] : []));
  const [failed, setFailed] = useState<number | null>(null);
  const asking = useRef(new Set<number>());
  const wanted = useRef(current);
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";

  const load = useCallback(
    (n: number) => {
      if (asking.current.has(n)) return;
      asking.current.add(n);
      fetchQuestion(attempt, n)
        .then((question) => setLoaded((before) => new Map(before).set(n, question)))
        .catch((error: unknown) => {
          noteFailure(error);
          // One fetched ahead fails quietly: it is asked for again when it is opened.
          if (wanted.current === n) setFailed(n);
        })
        .finally(() => asking.current.delete(n));
    },
    [attempt],
  );

  const isLoaded = current !== null && loaded.has(current);
  const isNextLoaded = next === null || loaded.has(next);
  useEffect(() => {
    wanted.current = current;
    if (current !== null && !isLoaded) load(current);
    else if (next !== null && !isNextLoaded) load(next);
  }, [current, next, isLoaded, isNextLoaded, load]);

  const retry = () => {
    setFailed(null);
    if (current !== null && !isLoaded) load(current);
  };
  const retryOnline = useEffectEvent(retry);
  useEffect(() => onReconnect(() => retryOnline()), []);

  const hasFailed = failed !== null && failed === current;
  // The page says "offline" a second after the connection drops; the browser knows at once.
  const waitsFor = isOffline || (hasFailed && !navigator.onLine) ? "connection" : hasFailed ? "retry" : "answer";
  return { question: isLoaded ? loaded.get(current)! : null, waitsFor, retry } as const;
}
