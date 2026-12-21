"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "./icons";
import type { Phase } from "./logic";
import { Tip } from "./Tip";

type Props = {
  phase: Phase;
  isSlow: boolean;
  /** The check waits for the connection. */
  isOffline?: boolean;
  isValid: boolean;
  hasDontKnow: boolean;
  /** "Choose an answer first" or "Choose 2 answers first". */
  hint: string;
  onCheck: () => void;
  onDontKnow: () => void;
  onRetry: () => void;
};

/** Watches a point at the card's bottom: while it is below the screen, the row is stuck there (phones only, see CSS). */
function useIsStuck() {
  const sentinel = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      const screenBottom = entry.rootBounds?.bottom ?? window.innerHeight;
      setIsStuck(!entry.isIntersecting && entry.boundingClientRect.top > screenBottom);
    });
    observer.observe(sentinel.current!);
    return () => observer.disconnect();
  }, []);

  return { sentinel, isStuck };
}

export function ActionRow({ phase, isSlow, isOffline, isValid, hasDontKnow, hint, onCheck, onDontKnow, onRetry }: Props) {
  const { sentinel, isStuck } = useIsStuck();
  const isChecking = phase === "checking";

  return (
    <>
      <div className="qc-actions" data-stuck={isStuck || undefined}>
        <div className="qc-actions-clip">
          <div className="qc-actions-row">
            {hasDontKnow && (
              <button type="button" className="qc-dontknow" onClick={onDontKnow} aria-disabled={isChecking || undefined}>
                I don&apos;t know
              </button>
            )}
            <div className="qc-check-col">
              <Tip label={hint} disabled={isValid}>
                <button
                  type="button"
                  className="qc-primary qc-check"
                  aria-disabled={!isValid || isChecking || undefined}
                  aria-busy={isChecking || undefined}
                  onClick={onCheck}
                >
                  {isChecking && <Spinner />}
                  Check answer
                </button>
              </Tip>
              <div role="status" className="qc-status">
                {isChecking && isOffline && (
                  <span className="qc-status-line">You&apos;re offline. We&apos;ll check it when you&apos;re back.</span>
                )}
                {isChecking && !isOffline && <span className="qc-checking-text">Checking…</span>}
                {isChecking && !isOffline && isSlow && <span className="qc-status-line">Still checking…</span>}
                {phase === "failed" && (
                  <span className="qc-status-line qc-error">
                    Couldn&apos;t check your answer. Check your connection.{" "}
                    <button type="button" className="qc-retry" onClick={onRetry}>
                      Try again
                    </button>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div ref={sentinel} aria-hidden="true" />
    </>
  );
}
