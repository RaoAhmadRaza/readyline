/** The scroll story in numbers. Progress runs from 0 to 1 while the section scrolls into place. */

/** Where section 5 left its example learner. */
export const START_SCORE = 47;
export const END_SCORE = 50;
export const TOTAL = 60;

export const CLICK_AT = 0.75;
const COUNT = { from: 0.35, to: 0.55 };
const TRAVEL = { from: 0.55, to: CLICK_AT };
/** Section 5 stops at three rules of four, so a quarter of the lever's way is left. */
const WAY_LEFT = 0.25;

const share = (progress: number, { from, to }: { from: number; to: number }) => Math.min(1, Math.max(0, (progress - from) / (to - from)));

export const scoreAt = (progress: number) => START_SCORE + Math.floor(share(progress, COUNT) * (END_SCORE - START_SCORE) + 1e-9);

/** Degrees the lever still has to go to READY. */
export const leverGapAt = (progress: number, fullSwing: number) => WAY_LEFT * fullSwing * (1 - share(progress, TRAVEL));

export const isReadyAt = (progress: number) => progress >= CLICK_AT;
