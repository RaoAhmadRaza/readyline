"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { clockText, spokenClock } from "@/components/mock-exam/logic";
import { useListFrame } from "./ListFrame";
import type { RunningView } from "./types";

const TICK_MS = 250;

/** The time runs from what the server said, never from this device's clock. At 0 the server is asked again. */
export function RunningCard({ title, href, secondsLeft, asOf }: Omit<RunningView, "kind">) {
  const { refresh } = useListFrame();
  const [left, setLeft] = useState(secondsLeft);
  const arrived = useRef<{ asOf: number; at: number } | null>(null);
  const askAgain = useEffectEvent(refresh);

  useEffect(() => {
    // Once for each reading: a kept page runs this again on return, and by then the reading is old.
    if (arrived.current?.asOf !== asOf) arrived.current = { asOf, at: performance.now() };
    const { at } = arrived.current;
    let hasAsked = false;
    const tick = () => {
      const next = Math.max(0, secondsLeft - Math.floor((performance.now() - at) / 1000));
      setLeft(next);
      if (next > 0 || hasAsked) return;
      hasAsked = true;
      askAgain();
    };
    const timer = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(timer);
  }, [secondsLeft, asOf]);

  return (
    <section className="mock-start-card">
      <h2 className="mock-start-card-title mock-start-running">
        <span>{title}</span>{" "}
        <span role="timer" aria-live="off">
          <span className="sr-only">{spokenClock(left)}</span>
          <span aria-hidden="true">{clockText(left)} left.</span>
        </span>
      </h2>
      <Link href={href} prefetch={false} className="mock-start-button">
        Go back to it
      </Link>
    </section>
  );
}
