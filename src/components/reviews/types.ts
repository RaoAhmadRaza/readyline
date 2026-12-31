import type { CheckResult, QuestionPublic } from "@/components/question/types";

/** One question the learner still gets wrong. Never holds an answer. */
export type Mistake = {
  id: string;
  /** May contain inline `code`. */
  text: string;
  topic: string;
  /** Section name, as in the exam's data. */
  section: string;
  /** How many times. */
  missed: number;
  /** Which of REVIEWS.intervals it waits for. */
  step: number;
  /** ISO date of the last review, or of the miss. */
  last: string;
};

export type SavedQuestion = {
  id: string;
  question: QuestionPublic;
  section: string;
  /** ISO time: also puts it back in its place after Undo. */
  savedAt: string;
  /** ISO date in the learner's time zone. */
  savedOn: string;
  /** Null until the learner has checked it: the page can't show what they haven't earned. */
  result: CheckResult | null;
};

/** What the server knows. src/mocks/reviews/page.ts fills it in. */
export type ReviewsFacts = {
  exam: { slug: string };
  /** ISO date in the learner's time zone. */
  today: string;
  /** Every section of the exam, most marks at risk first. */
  sections: { slug: string; name: string }[];
  mistakes: Mistake[];
  cleared: number;
  saved: SavedQuestion[];
};

export const TABS = ["due", "mistakes", "saved"] as const;
export type Tab = (typeof TABS)[number];

export type StartBody = { from: "due"; limit?: number } | { from: "mistakes"; section?: string };

export type DueView = {
  title: string;
  detail: string | null;
  /** Empty when nothing is due. The first is the main one. */
  starts: { label: string; limit?: number }[];
  newHref: string;
  /** Null when nothing comes back in the next days. */
  coming: { date: string; day: string; name: string; count: number }[] | null;
  steps: string[];
  wrong: string;
};
export type MistakeView = { id: string; text: string; topic: string; missed: string; isDue: boolean; when: string };
export type MistakesView = {
  title: string;
  cleared: string | null;
  groups: { slug: string; name: string; rows: MistakeView[] }[];
  /** The most questions in one go. */
  atOnce: number;
};
export type SavedView = Omit<SavedQuestion, "savedOn"> & { detail: string };

export type ReviewsView = { exam: string; counts: { due: number; mistakes: number }; due: DueView; mistakes: MistakesView; saved: SavedView[] };
