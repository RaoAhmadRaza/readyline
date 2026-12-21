"use client";

import { useLayoutEffect } from "react";
import { bannerText, fillBanner, flushAbandonQueue, readProgress } from "@/lib/progress";
import { bannerState } from "./deviceState";

/**
 * The inline scripts set the saved state before first paint, but React never runs them after a client-side
 * navigation (Back from the check, a <Link> to this page). This repeats their work then, and whenever storage changes.
 * It also sends any "start over" that was queued while offline.
 */
export function StateSync({ slug }: { slug: string }) {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>(".exam");
    const banner = root?.querySelector<HTMLElement>(".exam-banner");
    if (!root || !banner) return;
    const sync = () => {
      const progress = readProgress(slug);
      root.setAttribute("data-rl-state", bannerState(progress));
      fillBanner(banner, bannerText(progress, Date.now()));
    };
    sync();
    flushAbandonQueue();
    window.addEventListener("storage", sync);
    window.addEventListener("online", flushAbandonQueue);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("online", flushAbandonQueue);
    };
  }, [slug]);

  return null;
}
