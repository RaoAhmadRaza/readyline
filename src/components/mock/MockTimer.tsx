import type { CSSProperties, MouseEvent } from "react";
import { Eye } from "./icons";
import { clockText, minutesLeft, START_SECONDS } from "./mockDemo";

type Props = { timeLeft: number; isHidden: boolean; isWarning: boolean; onToggle: () => void; onJump: () => void };

export function MockTimer({ timeLeft, isHidden, isWarning, onToggle, onJump }: Props) {
  const jump = ({ altKey }: MouseEvent) => altKey && onJump();

  return (
    <div data-timer className="mock-timer">
      {/* The label changes once a minute, so a screen reader is never read the seconds. */}
      <div role="timer" aria-label={minutesLeft(timeLeft)} data-hidden={isHidden || undefined} data-warning={isWarning || undefined} className="mock-clock" onClick={jump}>
        {/* Alt+click jumps to the five minute warning, for demos. */}
        <span aria-hidden="true" className="mock-clock-pill" style={{ "--left": timeLeft / START_SECONDS } as CSSProperties}>
          <span className="mock-digits">
            {[...clockText(timeLeft)].map((char, i) => (
              <span key={i} className={char === ":" ? "mock-colon" : undefined}>
                {char}
              </span>
            ))}
          </span>
        </span>
      </div>
      <button type="button" aria-label={isHidden ? "Show the clock" : "Hide the clock"} data-hidden={isHidden || undefined} className="mock-hide" onClick={onToggle}>
        <Eye />
        <span>{isHidden ? "show" : "hide"}</span>
      </button>
    </div>
  );
}
