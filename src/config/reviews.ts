// Missed-question reviews. The scheduler and /method#reviews read these.
export const REVIEWS = {
  /** A missed question comes back this many days after the miss, then after each right answer. */
  intervals: [1, 3, 7],
  /** A wrong answer on a review sends the question back to this interval. */
  wrongResetsTo: 1,
};
