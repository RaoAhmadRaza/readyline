"use client";

import { useEffect, useRef, useState } from "react";
import type { MockApi } from "./api";
import { nextToLoad, retryDelay } from "./logic";
import { pause } from "./pause";
import type { MockQuestion } from "./types";

/** Loads the question on screen with its neighbours, then quietly all the others, so the mock works without a connection. In memory only. */
export function useMockQuestions(api: MockApi, total: number, current: number) {
  const [questions, setQuestions] = useState<ReadonlyMap<number, MockQuestion>>(new Map());
  const [hasFailed, setHasFailed] = useState(false);
  const loaded = useRef(new Map<number, MockQuestion>());
  const wanted = useRef(current);
  const wake = useRef<AbortController | null>(null);

  useEffect(() => {
    wanted.current = current;
    if (!loaded.current.has(current)) wake.current?.abort(); // don't wait out a pause: this one is on screen
  }, [current]);

  useEffect(() => {
    if (total === 0) return;
    let isStopped = false;
    async function loadAll() {
      let failures = 0;
      while (!isStopped) {
        const next = nextToLoad(total, wanted.current, (n) => loaded.current.has(n));
        if (!next) return;
        try {
          for (const { n, question } of await api.questions(next.from, next.count)) loaded.current.set(n, question);
          failures = 0;
          if (isStopped) return;
          setHasFailed(false);
          setQuestions(new Map(loaded.current));
        } catch {
          if (isStopped) return;
          setHasFailed(true);
          wake.current = new AbortController();
          await pause(retryDelay(++failures), wake.current.signal);
        }
      }
    }
    void loadAll();
    return () => {
      isStopped = true;
      wake.current?.abort();
    };
  }, [api, total]);

  const retry = () => {
    setHasFailed(false);
    wake.current?.abort();
  };
  return { questions, hasFailed, retry };
}
