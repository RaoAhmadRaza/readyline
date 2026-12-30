import "@/components/app-bar/app-bar.css";
import { KeysPopover } from "@/components/question/KeysPopover";
import type { PracticeStyle } from "./types";

const FLAG_AND_SAVE = [
  ["F", "Flag the question"],
  ["S", "Save the question"],
] as const;
const EXAM_KEYS = [
  ["Enter", "Next question"],
  ["Tab", "Options → Previous → Next"],
  ...FLAG_AND_SAVE,
] as const;

type Props = {
  /** null until the set is known. */
  place: { name: string; current: number; total: number } | null;
  style: PracticeStyle;
  onStop: () => void;
};

/** Practice hides the menu: Stop, which question this is, the keys, and a thin progress line. Same look as AppTopBar. */
export function PracticeBar({ place, style, onStop }: Props) {
  return (
    <header className="practice-top">
      <div className="app-bar">
        <div>
          <button type="button" className="app-bar-back practice-stop" onClick={onStop} aria-label="Stop">
            <svg viewBox="0 0 24 24" className="app-bar-icon" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="app-bar-wide" aria-hidden="true">
              Stop
            </span>
          </button>
        </div>
        {/* Decoration: the h1 and the progress bar say the same for screen readers. */}
        <p className="app-bar-context practice-place" aria-hidden="true">
          {place && (
            <>
              <span className="practice-name">{place.name}</span>
              <span className="practice-count">
                · {place.current} of {place.total}
              </span>
            </>
          )}
        </p>
        <div className="practice-end">
          <KeysPopover
            extraKeys={style === "exam" ? EXAM_KEYS : FLAG_AND_SAVE}
            withoutKeys={style === "exam" ? ["Enter", "Tab"] : []}
            side="bottom"
            align="end"
            className="qc-keys practice-keys"
          />
        </div>
      </div>
      {place ? (
        <div
          className="practice-line"
          role="progressbar"
          aria-label="Your place in the set"
          aria-valuemin={1}
          aria-valuemax={place.total}
          aria-valuenow={place.current}
          aria-valuetext={`Question ${place.current} of ${place.total}`}
        >
          <span style={{ width: `${(place.current / place.total) * 100}%` }} />
        </div>
      ) : (
        <div className="practice-line" />
      )}
    </header>
  );
}
