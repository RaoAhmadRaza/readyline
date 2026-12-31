export type PracticeSize = 10 | 20 | 30;
export type PracticeMode = "practice" | "exam";

export type PracticeChoice = {
  section: string;
  topic: string | null;
  size: PracticeSize;
  mode: PracticeMode;
};
