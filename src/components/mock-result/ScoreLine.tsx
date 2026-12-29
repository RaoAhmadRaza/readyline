import type { CSSProperties } from "react";
import type { ResultView } from "./logic";

const at = (value: number, total: number) => ({ "--at": `${(value / total) * 100}%` }) as CSSProperties;

/** The score on the LCD. The digits are a CSS counter, so they can count up without a script. */
export const Score = ({ right, total }: Pick<ResultView["score"], "right" | "total">) => (
  <span className="mock-result-lcd" aria-hidden="true">
    <span className="mock-result-now" style={{ "--mock-result-score": right } as CSSProperties} />
    <i className="mock-result-slash" />
    {total}
  </span>
);

/** The score between 0 and the most possible, with the pass mark above the line and the ready line below it. */
export const ScoreLine = ({ right, total, pass, ready }: ResultView["score"]) => (
  <div className="mock-result-line" style={at(right, total)} aria-hidden="true">
    <span className="mock-result-mark" style={at(pass, total)}>
      Pass {pass}
    </span>
    <span className="mock-result-track">
      <span className="mock-result-fill" />
    </span>
    <span className="mock-result-dot" />
    <span className="mock-result-mark mock-result-mark-below" style={at(ready, total)}>
      Ready {ready}
    </span>
  </div>
);
