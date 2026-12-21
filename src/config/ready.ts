// The ready rules (/method#ready). The ready line itself is computed per exam from its pass mark.
export const READY = {
  /** Percentage points above the pass mark. */
  marginPoints: 10,
  /** In a row, each at or above the ready line. */
  mocksInRow: 2,
  /** Every section at least this share, across those mocks. */
  sectionMinPct: 60,
  /** The latest of those mocks must be this recent. */
  freshDays: 14,
};
