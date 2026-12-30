export type ExamAnswer = "passed" | "not-this-time" | "not-yet";
export type Match = "yes" | "no" | "unsure";

/** What the learner told us after the exam. Always saved as a whole, so the latest one wins. */
export type Outcome = {
  answer: ExamAnswer;
  /** Passed: did our result match the real one? */
  match: Match | null;
  /** Passed: may we count it in our public results? */
  mayCount: boolean;
  /** Not this time: percentages from the result sheet by section name. Only the ones filled in. */
  sections: Record<string, number>;
};

export type DayLine = { date: string; day: string; text: string };
export type Fact = { big: string; small: string };
/** Practice for the weakest section, and where we know it from. */
export type NextStep = { section: string | null; from: "mocks" | "mock" | "check" | "sheet" | null; href: string };

/** What a save needs to find the same learner, exam and day again. `sample` exists on a development server only. */
export type SaveTo = { exam: string; examDate: string | null; sample: string | null };

export type ExamDayView = {
  examName: string;
  saveTo: SaveTo;
  today: string;
  timeZone: string;
} & (
  | { face: "no-plan"; startHref: string }
  | { face: "no-date"; /** The date the plan made up, until it has passed. */ targetDate: string | null }
  | { face: "before"; title: string; date: string; days: DayLine[] }
  | { face: "not-ready"; line: string; date: string; examDate: string; days: DayLine[]; practiseHref: string }
  | { face: "today" }
  | { face: "after"; date: string; outcome: Outcome | null; next: NextStep; sections: { name: string; href: string }[]; accessUntil: string | null }
);
