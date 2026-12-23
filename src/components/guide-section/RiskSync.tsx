"use client";

import { useLayoutEffect } from "react";
import { applyRisk, riskFor } from "./risk";

type Props = { exam: string; section: string; sectionOf: Record<string, string>; questions: number };

/**
 * After a client-side navigation the inline pre-paint script doesn't run, so this applies the strip before
 * paint. On a full load it repeats what the script did, which changes nothing.
 */
export function RiskSync({ exam, section, sectionOf, questions }: Props) {
  useLayoutEffect(() => {
    const band = document.querySelector("[data-gs-band]");
    if (!band) return;
    let n = null;
    try {
      n = riskFor(window.localStorage.getItem(`rl:check:${exam}`), exam, section, sectionOf, questions);
    } catch {
      // storage blocked: no strip
    }
    applyRisk(band, n);
  }, [exam, section, sectionOf, questions]);
  return null;
}
