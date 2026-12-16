import type { PointerEvent } from "react";
import type { AnswerOption as Option } from "@/data/codeSamples";

export type AnswerState = "idle" | "correct" | "wrong" | "revealed";

type Props = {
  option: Option;
  state: AnswerState;
  name: string;
  isPicked: boolean;
  onPick: () => void;
  onPoint: (event: PointerEvent) => void;
  onLeave: () => void;
  onFocus: () => void;
};

const SPARKS = [0, 60, 120, 180, 240, 300];

/** One exam answer. Everything that moves here is CSS driven by data-state, so it reverses and interrupts freely. */
export const AnswerOption = ({ option, state, name, isPicked, onPick, onPoint, onLeave, onFocus }: Props) => (
  <label data-option data-state={state} className="reading-option" onPointerMove={onPoint} onPointerLeave={onLeave}>
    <input type="radio" name={name} checked={isPicked} onChange={onPick} onFocus={onFocus} className="sr-only" />
    <span className="reading-option-label">{option.label}</span>
    <span className="reading-verdict">
      {state === "wrong" ? (
        <>
          <i className="reading-verdict-dot" /> Not quite
        </>
      ) : (
        <>
          Correct
          <span aria-hidden="true" className="reading-check">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <path pathLength="1" d="M4 13 9.5 18.5 20 6" />
            </svg>
            {SPARKS.map((angle) => (
              <i key={angle} style={{ rotate: `${angle}deg` }} />
            ))}
          </span>
        </>
      )}
    </span>
    <span className="reading-reason">
      <span>{option.reason}</span>
    </span>
  </label>
);
