import { useEffect, useState } from "react";

const STEP_MS = 1400;

/** Steps through the lines that have a note, one every 1.4 s. Esc stops it. */
export function useWalkthrough(notes: (string | null)[]) {
  const [step, setStep] = useState<number | null>(null);
  const stops = notes.flatMap((note, line) => (note ? [line] : []));
  const stopCount = stops.length;

  useEffect(() => {
    if (step === null) return;
    const timer = window.setTimeout(() => setStep(step + 1 < stopCount ? step + 1 : null), STEP_MS);
    const stopOnEscape = (event: KeyboardEvent) => event.key === "Escape" && setStep(null);
    window.addEventListener("keydown", stopOnEscape);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", stopOnEscape);
    };
  }, [step, stopCount]);

  return {
    line: step === null ? null : stops[step],
    progress: step === null ? 0 : (step + 1) / stopCount,
    toggle: () => setStep(step === null ? 0 : null),
    stop: () => setStep(null),
  };
}

export type Walkthrough = ReturnType<typeof useWalkthrough>;
