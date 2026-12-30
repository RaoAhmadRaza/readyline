"use client";

import { useEffect, useRef } from "react";

export const focusTitle = () => {
  // Next keeps earlier pages in memory, hidden.
  const title = [...document.querySelectorAll<HTMLElement>("[data-exam-day-title]")].find((element) => element.checkVisibility());
  title?.focus({ preventScroll: true });
  title?.scrollIntoView({ block: "center" });
};

/** The page turned to another face, or another date: the keyboard and the screen reader continue at the new title. */
export function TitleFocus({ watch }: { watch: string }) {
  const seen = useRef(watch);
  useEffect(() => {
    if (seen.current === watch) return;
    seen.current = watch;
    focusTitle();
  }, [watch]);
  return null;
}
