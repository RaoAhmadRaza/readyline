"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { todayIn } from "@/components/plan/logic";

const CHECK_MS = 60_000;
/** React runs effects twice in development; a real absence is longer. */
const AWAY_MS = 1000;
const OPEN_MENU = "[aria-haspopup][aria-expanded='true']";

const canReachServer = () =>
  fetch("/api/health", { method: "HEAD", cache: "no-store" }).then(
    ({ ok }) => ok,
    () => false,
  );

/** Reads the page again when the learner's day changes, and when they come back to a page kept in memory. */
export function DayWatch({ timeZone }: { timeZone: string }) {
  const router = useRouter();
  const day = useRef("");
  const leftAt = useRef(0);
  const isStale = useRef(false);

  useEffect(() => {
    let isGone = false;
    let isAsking = false;
    day.current ||= todayIn(timeZone);
    if (leftAt.current && Date.now() - leftAt.current > AWAY_MS) isStale.current = true;

    async function check() {
      const today = todayIn(timeZone);
      if (today !== day.current) isStale.current = true;
      if (!isStale.current || isAsking || document.hidden || document.querySelector(OPEN_MENU)) return;
      // Offline, a refresh would swap this page for the browser's error page. It stays, and the next check tries again.
      isAsking = true;
      const isReachable = await canReachServer();
      isAsking = false;
      if (!isReachable || isGone) return;
      isStale.current = false;
      day.current = today;
      router.refresh();
    }
    function onShow({ persisted }: PageTransitionEvent) {
      if (persisted) isStale.current = true;
      void check();
    }

    void check();
    const timer = window.setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    window.addEventListener("pageshow", onShow);
    return () => {
      isGone = true;
      leftAt.current = Date.now();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
      window.removeEventListener("pageshow", onShow);
    };
  }, [router, timeZone]);

  return null;
}
