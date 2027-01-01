// What the mock list page is told, and what it shows. Neither may ever hold a question, an answer or an account.

/** A finished mock as the list needs it. */
export type ListedMock = { attempt: string; n: number; /** ISO date in the learner's time zone. */ date: string; right: number };

export type MockListInput = {
  exam: { slug: string; name: string; readyScore: number };
  /** ISO date in the learner's time zone. */
  today: string;
  /** Null without a date of their own: the plan's target doesn't count. */
  examDate: string | null;
  /** Null for a free account, and when access has ended. */
  access: { paidOn: string } | null;
  /** Oldest first. */
  finished: ListedMock[];
  /** Started and not finished, in any exam. `secondsLeft` 0: the time is up. `asOf` tells one reading from the next. */
  open: { attempt: string; exam: { slug: string; name: string }; n: number; secondsLeft: number; asOf: number } | null;
  /** Mocks begun for this exam, finished or not. */
  started: number;
  /** The plan's mock dates, in order. */
  plannedDates: string[];
  /** This learner's time for one mock, with any extra time. */
  lengthSeconds: number;
};

export type StartDialogView = { title: string; points: string[]; refund: string | null };

export type RunningView = { kind: "running"; title: string; href: string; secondsLeft: number; asOf: number };
export type NextView = {
  kind: "next";
  n: number;
  planned: string | null;
  clock: { shown: string; questions: string; spoken: string };
  notice: string | null;
  dialog: StartDialogView;
};
export type CardView =
  | RunningView
  | { kind: "timeUp"; title: string; note: string; href: string }
  | { kind: "free"; href: string }
  | { kind: "notReady"; title: string }
  | { kind: "none"; title: string; note: string; href: string }
  | NextView;

export type FinishedRow = { n: number; date: string; right: number; total: number; pill: string; href: string };

export type MockListView = { card: CardView; finished: FinishedRow[]; later: string[]; rules: string[] };
