import type { CheckResult, QuestionPublic } from "@/components/question/types";

/** "practice" explains each answer at once; "exam" shows everything at the end of the set. */
export type PracticeStyle = "practice" | "exam";

export type Checked = { selected: string[]; dontKnow: boolean; result: CheckResult };

/** What the browser may know about a set. Never the answer to a question that isn't checked. */
export type PracticeSession = {
  id: string;
  /** Slug. */
  exam: string;
  style: PracticeStyle;
  /** For the top bar: "Application development", "All sections" or "Reviews". */
  name: string;
  /** Questions from several sections: the bar can't name one, so the card does. */
  isMixed: boolean;
  total: number;
  /** Counts from 1, like every question number here. */
  current: number;
  flagged: number[];
  /** Question ids. */
  saved: string[];
  /** Exam style only: what was chosen, by question number. */
  answers: Record<number, string[]>;
  /** Practice style: the current question, if it was already checked. */
  checked: Checked | null;
  /** Only when finished. */
  doneUrl?: string;
};

export type PracticeQuestion = {
  question: QuestionPublic;
  /** A review: this many days after it was missed. */
  reviewDays?: number;
};

/** Changes still to be saved. A later change to the same thing replaces the earlier one. */
export type Progress = {
  current?: number;
  flags?: Record<number, boolean>;
  saves?: Record<string, boolean>;
  answers?: Record<number, string[]>;
};

export type PracticeAnswer = { n: number; selected: string[]; dontKnow: boolean };
