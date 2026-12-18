const INSET = 0.1; // keeps the arrow clear of the bubble's round corners

/** Where item `i` of a full row sits, so the bubbles of the outer items stay inside the row. */
export const tipAt = (i: number, count: number) => INSET + (1 - 2 * INSET) * (i / (count - 1));
