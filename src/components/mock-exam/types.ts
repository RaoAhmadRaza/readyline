import type { QuestionPublic } from "@/components/question/types";

/** No section, topic, reason, source, guide link or right answer. */
export type MockQuestion = Omit<QuestionPublic, "section">;

export type MockStatus = "running" | "timeUp" | "finished";

export type MockSession = {
  id: string;
  /** Exam slug. */
  exam: string;
  /** 2 → "Mock 2" */
  number: number;
  status: MockStatus;
  /** Server clock when this was sent, and when the mock ends. Epoch ms. */
  now: number;
  endsAt: number;
  /** How many options each question needs: 1, or N for "Choose N". Its length is the question count. */
  needs: number[];
  /** Keyed by question number, from 1. */
  answers: Record<number, string[]>;
  flagged: number[];
  current: number;
  /** Only when finished. */
  resultUrl?: string;
};

/** One change to one question. `at` is the server-corrected time at which the learner made it. */
export type MockChange = { n: number; selected?: string[]; isFlagged?: boolean; at: number };

export type NumberedQuestion = { n: number; question: MockQuestion };
