// The plan builder's numbers that /method#plan prints.
// ponytail: mirrors src/lib/planConfig.ts on the screen-02 branch (same values); import that once merged.

export const PLAN = {
  mocks: 3,
  mockMinutes: 105,
  /** Mocks go in this many final days before the exam. */
  mockWindowDays: 14,
  /** "No date yet": the plan aims this many weeks out. */
  targetWeeksNoDate: 6,
  /** Study minutes a plan needs, per exam slug. */
  minutesNeeded: { "b2c-commerce-developer": 1800, "agentforce-sales-consultant": 1500 } as Record<string, number>,
};

/** Values still to be tuned with real learners: the page prints "(proposal)" after each. */
export const PLAN_PROPOSALS: (keyof typeof PLAN)[] = ["targetWeeksNoDate", "minutesNeeded"];
