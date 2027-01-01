import type { CheckResult } from "@/components/question/types";

export type CheckVersion = "A" | "B";

export type CheckAnswer = {
  selected: string[];
  dontKnow: boolean;
  correct: boolean;
  /** Stored only after checking. */
  result: CheckResult;
  timeMs: number;
  at: string;
};

/** An answer the learner checked that the server hasn't confirmed yet. */
export type PendingAnswer = { questionId: string; selected: string[]; dontKnow: boolean; timeMs: number };

export interface CheckSession {
  id: string;
  exam: string;
  version: CheckVersion;
  guestId: string;
  /** 10 question ids, fixed per version. */
  order: string[];
  /** 0-based: the question the learner has reached. It moves on when they press Next or come back later, not when they check. */
  current: number;
  answers: Record<string, CheckAnswer>;
  status: "in_progress" | "finished";
  /** Set on finishing: the section losing the most, for the exam page's banner. */
  topSection?: string;
  /** Set when a retake repeats version A. */
  repeatOfVersion?: "A";
}

export type FinishResponse = { resultUrl: string; score: number; topSection?: string };
