// How each exam's 400 original questions are split. Mock questions never appear in practice or the check.
// The check's share is counted from the check bank itself (see lib in components/trust/method).
export const QUESTION_BANK = {
  mocks: 3,
  questionsPerMock: 60,
  practice: 200,
  /** New practice questions a free account gets each day. Proposal. */
  freePerDay: 10,
};
