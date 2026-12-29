"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { ServerClock } from "./clock";
import { EyeIcon, EyeOffIcon } from "./icons";
import { clockText, noticeAt, spokenClock, type NoticeMinutes } from "./logic";

type MockBarProps = {
  /** null until the mock is known. */
  number: number | null;
  /** null while loading. */
  secondsLeft: number | null;
  isClockHidden?: boolean;
  /** Left out in "time's up" and "other tab", like `onFinish`. */
  onToggleClock?: () => void;
  onFinish?: () => void;
  notice?: NoticeMinutes | null;
};

export function MockBar({ number, secondsLeft, isClockHidden = false, onToggleClock, onFinish, notice = null }: MockBarProps) {
  return (
    <header className="mock-exam-bar" data-notice={notice !== null || undefined}>
      <div className="mock-exam-bar-in">
        <div className="mock-exam-bar-start">
          <h1 className="mock-exam-title">{number === null ? <span className="sr-only">Mock</span> : `Mock ${number}`}</h1>
          {notice !== null && (
            <p className="mock-exam-notice" aria-hidden="true">
              {notice} minutes <span>left.</span>
            </p>
          )}
        </div>
        <div className="mock-exam-clock" role="timer" aria-live="off">
          {secondsLeft !== null && (
            <>
              <span className="sr-only">{isClockHidden ? "Clock hidden" : spokenClock(secondsLeft)}</span>
              {!isClockHidden && <span aria-hidden="true">{clockText(secondsLeft)}</span>}
            </>
          )}
        </div>
        <div className="mock-exam-bar-end">
          {onToggleClock && (
            <button type="button" className="mock-exam-eye" onClick={onToggleClock}>
              {isClockHidden ? <EyeOffIcon /> : <EyeIcon />}
              <span>{isClockHidden ? "Show clock" : "Hide clock"}</span>
            </button>
          )}
          {onFinish && (
            <button type="button" className="mock-exam-finish" onClick={onFinish}>
              <span>Finish</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

const TICK_MS = 250;

/** Worked out again on every tick, never counted down. Only the bar re-renders. */
function useSecondsLeft(clock: ServerClock) {
  const [seconds, setSeconds] = useState(() => clock.secondsLeft());
  useEffect(() => {
    const update = () => setSeconds(clock.secondsLeft());
    const timer = setInterval(update, TICK_MS);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [clock]);
  return seconds;
}

type RunningBarProps = Omit<MockBarProps, "secondsLeft" | "notice"> & {
  clock: ServerClock;
  onNotice?: (minutes: NoticeMinutes) => void;
  onTimeUp?: () => void;
};

/** The bar with a running clock. */
export function RunningBar({ clock, onNotice, onTimeUp, ...bar }: RunningBarProps) {
  const seconds = useSecondsLeft(clock);
  const notice = noticeAt(seconds);
  const tellNotice = useEffectEvent((minutes: NoticeMinutes) => onNotice?.(minutes));
  const tellTimeUp = useEffectEvent(() => onTimeUp?.());
  useEffect(() => {
    if (notice !== null) tellNotice(notice);
  }, [notice]);
  useEffect(() => {
    if (seconds === 0) tellTimeUp();
  }, [seconds]);
  return <MockBar {...bar} secondsLeft={seconds} notice={onNotice ? notice : null} />;
}
