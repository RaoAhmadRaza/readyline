import type { Token } from "@/components/reading/tokens.generated";

export type QuestionContext = "q1" | "check" | "guide" | "mock" | "practice";

export type QuestionOption = { id: string; text: string; isCode?: boolean };

/** What the page receives BEFORE answering. It never holds a correctness field. */
export interface QuestionPublic {
  id: string;
  /** "#B2C-0142": stable for the question's life, even when the option order changes. */
  ref: string;
  /** Counts up from "1". Raise it with every change to the text or options, so a report names what the learner saw. */
  version: string;
  /** Left out in a mock: the learner must not see which section a question tests, so the server never sends it. */
  section?: string;
  /** Supports inline `code` spans. */
  text: string;
  /** `tokens` are highlighted ahead of time (assets/source/reading/highlight.mjs), so no highlighter ships. */
  code?: { file?: string; lang: "js" | "html" | "isml"; source: string; tokens?: Token[][] };
  mode: "single" | "multi";
  /** N for "Choose N". Multi only. */
  choose?: number;
  /** Already shuffled server-side, 2–6 items. */
  options: QuestionOption[];
}

/** Returned by the server AFTER answering. */
export interface CheckResult {
  correct: boolean;
  dontKnow: boolean;
  correctOptionIds: string[];
  verdict: string;
  reasons: Record<string, string>;
  /** May contain inline `code`. */
  easyToMixUp?: string;
  source: { title: string; url: string; checkedAt: string };
  guide: { title: string; href: string };
  /** Practice only: the most tempting wrong option. `text` says why it looks right, then why it isn't, and replaces its reason. */
  trap?: { optionId: string; text: string };
  /** Practice only: an exact part of the question's text. */
  decidingWords?: string;
  /** Practice only, after a miss. */
  comesBackInDays?: number;
}

export type CheckBody = { selected: string[]; dontKnow: boolean };
