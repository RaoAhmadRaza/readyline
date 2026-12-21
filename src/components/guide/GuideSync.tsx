"use client";

import { useLayoutEffect } from "react";
import { applyGuide, guideView, type GuideSize } from "./personalise";

/**
 * After a client-side navigation the inline pre-paint scripts don't run, so this applies the same view before
 * paint. On a full load it repeats what the scripts did, which changes nothing.
 */
export function GuideSync({ exam, sectionOf, sizes }: { exam: string; sectionOf: Record<string, string>; sizes: GuideSize[] }) {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-guide-root]");
    if (!root) return;
    let view = null;
    try {
      view = guideView(window.localStorage.getItem(`rl:check:${exam}`), exam, sectionOf, sizes);
    } catch {
      // storage blocked: the first-visit page
    }
    root.setAttribute("data-rl-guide", view?.top ? "result" : "none");
    applyGuide(root, view);
  }, [exam, sectionOf, sizes]);
  return null;
}
