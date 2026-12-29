"use client";

import { useEffect, useRef, useState } from "react";
import { clockText, secondsLeft } from "@/components/mock-exam/logic";
import { GoLink } from "./GoLink";
import { ClockIcon } from "./icons";

const TICK_MS = 250;
const SPOKEN_MINUTES = [5, 1];

type MockRunningProps = { n: number; href: string; endsAt: number; /** The server's time when it sent this page. */ now: number };

export function MockRunning({ n, href, endsAt, now }: MockRunningProps) {
  const first = secondsLeft(endsAt, now);
  const [left, setLeft] = useState(first);
  const server = useRef<{ now: number; offset: number } | null>(null);

  useEffect(() => {
    // The device's own clock may be wrong, so only its distance from the server's counts. Measured once for each `now`:
    // a kept page runs this again when the learner comes back, and by then `now` is old.
    if (server.current?.now !== now) server.current = { now, offset: now - Date.now() };
    const { offset } = server.current;
    const tick = () => setLeft(secondsLeft(endsAt, Date.now() + offset));
    const timer = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(timer);
  }, [endsAt, now]);

  const isEnded = left === 0;
  const spoken = SPOKEN_MINUTES.findLast((minutes) => left <= minutes * 60 && first > minutes * 60);
  const minutes = Math.round(first / 60);
  return (
    <section className="hs-card hs-big hs-mock" aria-labelledby="hs-title">
      <ClockIcon />
      <div key={String(isEnded)} className={isEnded && first > 0 ? "hs-swap" : undefined}>
        <h1 id="hs-title" tabIndex={-1} data-home-title="" className="hs-title">
          {isEnded ? `Mock ${n} has ended.` : `Mock ${n} is running.`}
        </h1>
        {!isEnded && (
          <p className="hs-title hs-left-time">
            <span className="hs-live">{clockText(left)} left.</span>
            <span className="hs-no-script">{minutes > 0 ? `About ${minutes} ${minutes === 1 ? "minute" : "minutes"} left.` : "Less than a minute left."}</span>
          </p>
        )}
        <GoLink href={href} className="hs-button hs-button-wide">
          {isEnded ? "Go to your result" : "Go back to it"}
        </GoLink>
      </div>
      <p role="status" className="sr-only">
        {isEnded && first > 0 ? `Mock ${n} has ended.` : spoken ? `${spoken} ${spoken === 1 ? "minute" : "minutes"} left in mock ${n}.` : ""}
      </p>
    </section>
  );
}
