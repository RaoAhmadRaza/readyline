"use client";

import { useRef, useState } from "react";
import type { Exam } from "@/data/exams";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { CodeCard, ScenarioCard } from "./CodeCard";

/** Turns edge-on, swaps content, turns back. With reduced motion it fades instead. */
export function FlipCard({ variant }: { variant: Exam["card2"] }) {
  const card = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(variant);

  useGSAP(
    () => {
      const isSwapping = variant !== shown;
      const isReduced = prefersReducedMotion();
      gsap.to(card.current, {
        ...(isReduced ? { opacity: isSwapping ? 0 : 1 } : { rotationY: isSwapping ? 90 : 0 }),
        duration: 0.25,
        ease: isSwapping ? "power2.in" : "power2.out",
        overwrite: true,
        onComplete: isSwapping ? () => setShown(variant) : undefined,
      });
    },
    { dependencies: [variant, shown] },
  );

  return <div ref={card}>{shown === "code" ? <CodeCard /> : <ScenarioCard />}</div>;
}
