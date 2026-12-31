import type { HomeExam, HomeTask } from "@/components/home-screen/logic";
import type { Checked } from "@/components/practice/types";
import type { QuestionPublic } from "@/components/question/types";
import type { SectionScore } from "@/lib/strength";

/** Only "right" earns the mark. */
export type AnswerState = "right" | "wrong" | "unknown" | "blank";

/** One answer the learner may see: with its explanation, and which topic it tests. */
export type DoneRow = {
  n: number;
  state: AnswerState;
  isFlagged: boolean;
  isSaved: boolean;
  topic: { title: string; href: string };
  question: QuestionPublic;
  checked: Checked;
};

/** What the server knows about a set. src/mocks/practice/done.ts fills it in. */
export type DoneFacts = {
  id: string;
  exam: HomeExam;
  name: string;
  isReview: boolean;
  total: number;
  /** Finished, or nothing left to answer. */
  isOver: boolean;
  answered: number;
  /** Before the end: the checked questions of practice style, and none of exam style. */
  rows: DoneRow[];
  /** All answers in the set's section, before it and after it. Null when the set mixes sections. */
  strength: { section: string; before: SectionScore; after: SectionScore } | null;
  /** Still due today, without this session. */
  reviewsDue: number;
  /** What is left of today's plan, without this set. */
  tasks: HomeTask[];
};
