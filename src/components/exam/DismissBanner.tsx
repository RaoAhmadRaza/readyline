"use client";

import type { MouseEvent } from "react";
import { CrossIcon } from "@/components/question/icons";
import { dismissKey } from "@/lib/progress";

/** Fade (150 ms), then collapse (200 ms): see .exam-banner-wrap[data-leaving]. */
const LEAVE_MS = 350;

/** Hides the banner for this visit only (sessionStorage); it is back on the next visit. */
export function DismissBanner({ slug }: { slug: string }) {
  const dismiss = (event: MouseEvent<HTMLButtonElement>) => {
    try {
      window.sessionStorage.setItem(dismissKey(slug), "1");
    } catch {
      // storage blocked: hidden until the page is reloaded
    }
    const wrap = event.currentTarget.closest<HTMLElement>(".exam-banner-wrap");
    const root = wrap?.closest<HTMLElement>(".exam");
    if (!wrap || !root) return;
    document.getElementById("question-1-title")?.focus({ preventScroll: true });
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    wrap.setAttribute("data-leaving", "");
    setTimeout(
      () => {
        root.setAttribute("data-rl-dismissed", "");
        wrap.removeAttribute("data-leaving");
      },
      isReduced ? 0 : LEAVE_MS,
    );
  };

  return (
    <button type="button" aria-label="Hide saved progress for this visit" className="exam-banner-close" onClick={dismiss}>
      <CrossIcon />
    </button>
  );
}
