"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";

/** As long as the count in practice-done.css. */
const COUNT_MS = 800;
const SKIP_EVENTS = ["pointerdown", "keydown", "wheel"] as const;
const noSubscribe = () => () => {};

/** The score on the LCD. It counts up when the learner comes from the set; a refresh shows it at once. The title says it in words. */
export function Score({ right, total }: { right: number | null; total: number }) {
  const isFromInside = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [isCounting, setIsCounting] = useState(isFromInside);

  useEffect(() => {
    if (!isCounting) return;
    const stop = (event?: Event) => {
      if (event instanceof KeyboardEvent && event.repeat) return; // still held from "Finish set"
      setIsCounting(false);
    };
    // Not cleared on cleanup: a page kept hidden after leaving must not count again when Back shows it.
    window.setTimeout(stop, COUNT_MS);
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
    return () => SKIP_EVENTS.forEach((type) => window.removeEventListener(type, stop, { capture: true }));
  }, [isCounting]);

  return (
    <p className="practice-done-lcd" aria-hidden="true" data-counting={isCounting || undefined}>
      {right === null ? <span>--</span> : <span className="practice-done-now" style={{ "--practice-done-score": right } as CSSProperties} />}
      <i className="practice-done-slash" />
      {total}
    </p>
  );
}
