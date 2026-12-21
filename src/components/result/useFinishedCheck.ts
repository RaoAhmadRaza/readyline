"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { checkKey, deriveProgress, PROGRESS_TTL_DAYS, readProgress } from "@/lib/progress";
import { parseFinishedSession, type FinishedCheck } from "./session";

const readLocal = (slug: string): unknown => {
  try {
    return JSON.parse(window.localStorage.getItem(checkKey(slug)) ?? "null");
  } catch {
    return null; // storage blocked or malformed
  }
};

const writeLocal = (slug: string, session: unknown) => {
  try {
    window.localStorage.setItem(checkKey(slug), JSON.stringify(session));
  } catch {
    // storage blocked: the server keeps it
  }
};

/**
 * The finished check, from this device first, then from the server by the guest cookie. With no finished check
 * it redirects: to the next question of one in progress, or to the exam page.
 */
export function useFinishedCheck<Q extends { id: string }>(slug: string, questions: Q[]): FinishedCheck<Q> | null {
  const router = useRouter();
  const [check, setCheck] = useState<FinishedCheck<Q> | null>(null);

  // A layout effect, so a result already on this device replaces the skeleton before the next paint.
  useLayoutEffect(() => {
    const local = parseFinishedSession(readLocal(slug), slug, questions);
    if (local) return setCheck(local); // eslint-disable-line react-hooks/set-state-in-effect -- one read of browser storage
    const progress = readProgress(slug);
    if (progress.kind === "check_in_progress") return router.replace(`/exams/${slug}/check?q=${progress.next}`);

    let isCancelled = false;
    fetch(`/api/check/latest?exam=${encodeURIComponent(slug)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { session?: unknown } | null) => {
        if (isCancelled) return;
        const remote = parseFinishedSession(body?.session, slug, questions);
        if (remote) {
          writeLocal(slug, body?.session);
          return setCheck(remote);
        }
        const elsewhere = deriveProgress(slug, JSON.stringify(body?.session ?? null), null, Date.now(), PROGRESS_TTL_DAYS).progress;
        router.replace(elsewhere.kind === "check_in_progress" ? `/exams/${slug}/check?q=${elsewhere.next}` : `/exams/${slug}`);
      })
      .catch(() => !isCancelled && router.replace(`/exams/${slug}`));
    return () => {
      isCancelled = true;
    };
  }, [slug, questions, router]);

  return check;
}
