import type { MockQuestion } from "@/components/mock-exam/types";
import type { CheckResult } from "@/components/question/types";

/** Blank: nothing chosen, or fewer than the question asks for. Wrong and blank both cost the mark. */
export type AnswerState = "right" | "wrong" | "blank";

/** One line of the list. */
export type ReviewRow = { n: number; state: AnswerState; isFlagged: boolean; section: string; text: string };

/** One question with its answer. Only a finished mock has these. */
export type ReviewQuestion = {
  n: number;
  question: MockQuestion;
  selected: string[];
  isBlank: boolean;
  result: CheckResult;
  /** Wrong and blank questions only. */
  practise: { label: string; href: string } | null;
  /** Fixed after this mock was finished. `on`: "20 January". */
  corrected: { on: string; isRescored: boolean } | null;
};

export type ReviewSection = { slug: string; name: string };
