// A set as its last page (screen 20) shows it. Server only: these rows hold answers, so only what the learner may see goes in.
import "server-only";
import type { DoneFacts, DoneRow } from "@/components/practice-done/types";
import type { ExamPageData } from "@/data/exams/types";
import { latestMocks, sumSection } from "@/lib/strength";
import type { Account } from "@/mocks/auth";
import { homeFacts, reviewsDue } from "@/mocks/home";
import { dueCount } from "@/mocks/reviews/page";
import { isAllChecked, resultFor, rightCount, savedOf, type PracticeSet } from "./store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

function rowAt(set: PracticeSet, n: number, saved: ReadonlyMap<string, string>): DoneRow {
  const { question } = set.items[n - 1];
  const { selected = [], dontKnow = false } = set.given[n] ?? {};
  const isBlank = !dontKnow && selected.length === 0;
  const result = resultFor(set, n);
  return {
    n,
    state: result.correct ? "right" : isBlank ? "blank" : dontKnow ? "unknown" : "wrong",
    isFlagged: set.flagged.has(n),
    isSaved: saved.has(question.id),
    topic: result.guide,
    question,
    checked: { selected, dontKnow: dontKnow || isBlank, result: isBlank ? { ...result, verdict: `You left this blank. ${result.verdict}` } : result },
  };
}

export function doneFacts(set: PracticeSet, account: Learner, exam: ExamPageData): DoneFacts {
  const isOver = set.isFinished || isAllChecked(set);
  const isReview = set.reviewDays !== undefined;
  const numbers = set.items.map((_, i) => i + 1);
  const isAnswered = (n: number) => set.given[n] !== undefined && (set.given[n].dontKnow || set.given[n].selected.length > 0);
  const answered = numbers.filter(isAnswered);
  // Exam style explains nothing before its end.
  const shown = isOver ? numbers : set.style === "exam" ? [] : answered;
  const home = homeFacts(account, exam);

  const earlier = set.earlier ?? { right: 0, of: 0 };
  const inMocks = sumSection(latestMocks(home.mocks), set.name);
  const before = { right: inMocks.right + earlier.right, of: inMocks.of + earlier.of };
  const after = { right: before.right + rightCount(set), of: before.of + set.items.length };

  // What this set was itself is left out here, whether or not it was enough to tick the task.
  const isLeft = ({ type, section, isDone }: DoneFacts["tasks"][number]) => !isDone && type !== "reviews" && !(type === "drill" && section === set.name);

  return {
    id: set.id,
    exam: home.exam,
    name: set.name,
    isReview,
    total: set.items.length,
    isOver,
    answered: answered.length,
    rows: shown.map((n) => rowAt(set, n, savedOf(account.id))),
    strength: set.isMixed ? null : { section: set.name, before, after },
    reviewsDue: set.isCounted ? dueCount(account, exam) : Math.max(0, reviewsDue(account, home.exam) - (isReview ? set.items.length : 0)),
    tasks: home.tasks.filter(isLeft),
  };
}

// ---- "sample-done-slow" takes 3 seconds. "sample-done-failed" fails the first time each learner opens it. ----

const holder = globalThis as typeof globalThis & { __rlDoneFailed?: Set<string> };
const failed = (holder.__rlDoneFailed ??= new Set());

export async function loadDone(set: PracticeSet, account: Learner, exam: ExamPageData): Promise<DoneFacts> {
  if (set.id.startsWith("sample-done-slow")) await new Promise((resolve) => setTimeout(resolve, 3000));
  const key = `${account.id}/${set.id}`;
  if (set.id.startsWith("sample-done-failed") && !failed.has(key)) {
    failed.add(key);
    throw new Error("Sample: the set could not be read.");
  }
  return doneFacts(set, account, exam);
}
