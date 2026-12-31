import type { CSSProperties } from "react";
import type { MovedView } from "./logic";

/** Solid: what the learner had and kept. The end piece is what this set added, or took away. */
export function Moved({ section, before, after, words }: MovedView) {
  const from = before ?? after;
  const style = { "--low": `${Math.min(from, after)}%`, "--high": `${Math.max(from, after)}%` } as CSSProperties;
  return (
    <div className="practice-done-moved">
      <h2 className="practice-done-label">What moved</h2>
      <p className="practice-done-moved-line">
        <span>{section}</span>{" "}
        <b>
          {before !== null && (
            <>
              {before}% <span aria-hidden="true">→</span>
              <span className="sr-only">to</span>{" "}
            </>
          )}
          {after}%
        </b>
      </p>
      <span className="practice-done-bar" style={style} data-drop={from > after || undefined} aria-hidden="true">
        <span className="practice-done-kept" />
        {from !== after && <span className="practice-done-change" />}
      </span>
      <p className="practice-done-small">{words}</p>
    </div>
  );
}
