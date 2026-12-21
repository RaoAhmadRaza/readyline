// The refund rule, read by the contact page's quick answer. Confirm before launch.
// ponytail: the pricing page still writes "14 days" and "two mocks" as text; read from here when it is next touched.

export const REFUNDS = {
  /** Full refund within this many days of paying. */
  days: 14,
  /** ...if the learner started fewer than this many mocks. */
  mocksStarted: 2,
} as const;

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** "two" for 2: small counts read better as words in a sentence. */
export const inWords = (n: number) => WORDS[n] ?? String(n);
