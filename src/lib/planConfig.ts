// The plan builder's numbers (src/lib/planBuilder.ts). Every value is a PROPOSAL to tune with real learners;
// /method#plan must say so. Import-free so node tests and the server share it.

export type PlanConfig = {
  /** "No date yet": the plan aims this many weeks out and calls it a target. */
  targetWeeksNoDate: number;
  /** One full mock in one sitting. */
  mockMinutes: number;
  mocks: number;
  /** Mocks go in this many final days before the exam. */
  mockWindowDays: number;
  /** The last days before the exam: reviews only, nothing new and no mock. */
  reviewOnlyDays: number;
  /** Study minutes a plan needs before the exam, per exam slug. */
  minutesNeeded: Record<string, number>;
  /** Below this share of `minutesNeeded`, the time check shows. */
  shortThreshold: number;
  drillMinutesPerQuestion: number;
  /** The largest practice set there is (screen 18): a longer task could never be finished in one. */
  maxDrillQuestions: number;
  /** A reading task takes its topic's own reading time and this much for its quick check… */
  quickCheckMinutes: number;
  /** …but never more than this. */
  readMinutes: number;
  reviewMinutesPerQuestion: number;
  /** A missed question comes back this many days after the miss, then after each review. */
  reviewOffsets: number[];
  /** Days with at least this many minutes hold work in two sections; shorter days in one (reviews count as one). */
  twoTaskMinutes: number;
  /** "Focus" mode drills only this many of the riskiest sections; the rest get one Read. */
  focusSections: number;
};

export const PLAN_CONFIG: PlanConfig = {
  targetWeeksNoDate: 6,
  mockMinutes: 105,
  mocks: 3,
  mockWindowDays: 14,
  reviewOnlyDays: 2,
  // PROPOSAL: 30 h for B2C (half the exam is code reading), 25 h for Sales. Tune with real learners.
  minutesNeeded: { "b2c-commerce-developer": 1800, "agentforce-sales-consultant": 1500 },
  shortThreshold: 0.85,
  drillMinutesPerQuestion: 1.5,
  maxDrillQuestions: 30,
  quickCheckMinutes: 5,
  readMinutes: 20,
  reviewMinutesPerQuestion: 1.5,
  reviewOffsets: [1, 3, 7],
  twoTaskMinutes: 60,
  focusSections: 2,
};
