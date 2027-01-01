import type { StartBody } from "@/components/reviews/types";

export const SIZES = [10, 20, 30] as const;

export type PracticeSize = (typeof SIZES)[number];
export type PracticeMode = "practice" | "exam";

export type PracticeChoice = {
  /** A section's name in addresses, or "all". */
  section: string;
  topic: string | null;
  size: PracticeSize;
  mode: PracticeMode;
};

export type Topic = { id: string; title: string };

export type SectionRow = {
  slug: string;
  name: string;
  /** Percent of the exam. */
  weight: number;
  /** From the latest full mocks and finished practice; null before either. `isEarly`: too few answers to trust the percentage. */
  strength: { pct: number; isWeak: boolean; isEarly: boolean } | null;
  /** Questions not seen yet, of `total` in the bank. */
  unseen: number;
  total: number;
  topics: Topic[];
};

/** What "Start a new one" sends: a choice, or "practise my mistakes" as on the reviews page. */
export type Again = PracticeChoice | Extract<StartBody, { from: "mistakes" }>;

export type StartFacts = {
  exam: { slug: string; guideHref: string };
  /** False while this exam has no practice questions to serve. */
  hasQuestions: boolean;
  /** The most marks at risk first. */
  rows: SectionRow[];
  /** New questions left today on a free account; null with full access. */
  freeLeft: number | null;
  reviews: { count: number; minutes: number } | null;
  /** The latest unfinished set, and what starts another like it: null when a set of mistakes has none left. */
  unfinished: { id: string; name: string; at: number; total: number; again: Again | null } | null;
};
