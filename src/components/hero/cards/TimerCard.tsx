"use client";

import { Fragment, useEffect, useState } from "react";
import { formatTimer } from "../switch.logic";

export function TimerCard({ seconds, isLive }: { seconds: number; isLive: boolean }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (!isLive) return;
    const id = setInterval(() => setLeft((value) => (value > 0 ? value - 1 : seconds)), 1000);
    return () => clearInterval(id);
  }, [isLive, seconds]);

  return (
    <div className="card card-timer bg-navy">
      <div className="timer-panel">
        <span className="timer-ghost">88:88:88</span>
        <span className="relative">
          {formatTimer(left)
            .split(":")
            .map((part, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="timer-colon">:</span>}
                {part}
              </Fragment>
            ))}
        </span>
      </div>
    </div>
  );
}
