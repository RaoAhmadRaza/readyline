import type { QuestionPublic } from "@/components/question/types";

/** A check question as the page may see it: no answer data. `section` is the exam data's section name, exactly. */
export type CheckQuestion = QuestionPublic & {
  section: string;
  /** One line for the result page's expanded rows. */
  summary: string;
  /** Not reviewed yet: must not ship. */
  draft: boolean;
};

/** The 20 check questions per exam are kept apart from practice and mocks. Version B is the check build's (screen 4). */
export type CheckBank = { A: CheckQuestion[]; B?: CheckQuestion[] };
