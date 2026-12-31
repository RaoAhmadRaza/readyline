"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** React runs effects twice in development; a real absence is longer. */
const AWAY_MS = 1000;

/** Next keeps this page in memory after the learner leaves, and runs its effects again on return: the lists have moved on by then. */
export function useRefreshOnReturn() {
  const router = useRouter();
  const leftAt = useRef(0);
  useEffect(() => {
    // Offline, a refresh would swap this page for the browser's error page.
    const refresh = () => navigator.onLine && router.refresh();
    if (leftAt.current && Date.now() - leftAt.current > AWAY_MS) refresh();
    const onPageShow = ({ persisted }: PageTransitionEvent) => persisted && refresh();
    window.addEventListener("pageshow", onPageShow);
    return () => {
      leftAt.current = Date.now();
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);
}
