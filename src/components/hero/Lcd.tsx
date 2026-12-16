import type { CSSProperties } from "react";

/**
 * Seven-segment score, always five characters with the slash in the middle ("47/60").
 * React renders it once; after that GSAP writes the digits (see lcdMotion.ts), so keep `value` constant.
 */
export const Lcd = ({ value, style }: { value: string; style?: CSSProperties }) => (
  <span data-lcd aria-hidden="true" className="lcd" style={style}>
    <span className="lcd-ghost">
      88
      <i className="lcd-slash" />
      88
    </span>
    <span data-lcd-ink className="lcd-ink">
      {[...value].map((char, i) =>
        char === "/" ? <i key={i} className="lcd-slash" /> : <span key={i}>{char}</span>,
      )}
    </span>
  </span>
);
