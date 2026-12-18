import type { CSSProperties } from "react";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Each digit is a strip of 0 to 9 that slides to its value. For the eye only: say the number in words nearby. */
export const RollingNumber = ({ value }: { value: number }) => (
  <span aria-hidden="true" className="cart-roll">
    {[...String(value)].map((digit, i, all) => (
      <span key={all.length - i} className="cart-roll-digit" style={{ "--digit": digit } as CSSProperties}>
        <span>
          {DIGITS.map((n) => (
            <i key={n}>{n}</i>
          ))}
        </span>
      </span>
    ))}
  </span>
);
