"use client";

import { useEffect } from "react";

/** Marks the cards once they are on screen, so their section bars grow once (see exams.css). Renders nothing. */
export function BarsGrow({ target }: { target: string }) {
  useEffect(() => {
    const grid = document.getElementById(target);
    if (!grid) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        grid.setAttribute("data-bars-in", "");
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(grid);
    return () => observer.disconnect();
  }, [target]);
  return null;
}
