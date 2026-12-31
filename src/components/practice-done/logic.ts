// What the end of a set says. Pure, so the tests check every state without a browser.
import { pageHref, practiceHref, taskView } from "@/components/home-screen/logic";
import { PRACTICE } from "@/config/practice";
import { REVIEWS } from "@/config/reviews";
import { percentOf, type SectionScore } from "@/lib/strength";
import type { AnswerState, DoneFacts, DoneRow } from "./types";

export type MovedView = { section: string; before: number | null; after: number; words: string };
export type DoneView = {
  title: string;
  /** Null for reviews, and while the set isn't over. */
  score: { right: number; total: number } | null;
  moved: MovedView | null;
  /** In place of `moved`, when there are too few answers. */
  tooFew: string | null;
  comesBack: string | null;
  next: { label: string; href: string };
  again: string | null;
  rows: DoneRow[];
  isOver: boolean;
  total: number;
};

const when = (days: number) => (days === 1 ? "tomorrow" : `in ${days} days`);
const comeBack = (count: number) => `${count === 1 ? "comes" : "come"} back ${when(REVIEWS.wrongResetsTo)}`;

/** "Cartridge paths" → "cartridge paths", but "ISML templates" and "Page Designer components" keep theirs. */
const inSentence = (title: string) => (/[A-Z]/.test(title.slice(1)) ? title : title.charAt(0).toLowerCase() + title.slice(1));

const isMiss = ({ state }: DoneRow) => state !== "right";

/** The topic missed most, if it was missed often enough. Of two, the one missed first. */
export function weakTopic(rows: readonly DoneRow[]) {
  const misses = new Map<string, { topic: DoneRow["topic"]; count: number }>();
  for (const { topic } of rows.filter(isMiss)) misses.set(topic.href, { topic, count: (misses.get(topic.href)?.count ?? 0) + 1 });
  const [most] = [...misses.values()].toSorted((a, b) => b.count - a.count);
  return most && most.count >= PRACTICE.topicMisses ? most.topic : null;
}

function titleOf({ isOver, isReview, answered, total, rows }: DoneFacts) {
  if (!isOver) return `You answered ${answered} of ${total}.`;
  const missed = rows.filter(isMiss).length;
  const right = total - missed;
  if (isReview) {
    const done = `${total} ${total === 1 ? "review" : "reviews"} done.`;
    if (missed === 0) return `${done} ${total === 1 ? "It" : "All"} moved on.`;
    if (right === 0) return `${done} ${total === 1 ? "It" : "All"} ${comeBack(total)}.`;
    return `${done} ${right} moved on, ${missed} ${comeBack(missed)}.`;
  }
  const score = `${right} of ${total}.`;
  if (missed === 0) return `${score} Nothing comes back from this set.`;
  const topic = weakTopic(rows);
  return topic ? `${score} You keep missing ${inSentence(topic.title)}.` : `${score} No single topic is holding you back.`;
}

const isEnough = ({ of }: SectionScore) => of >= PRACTICE.minAnswersForStrength;

function movedOf({ section, before, after }: NonNullable<DoneFacts["strength"]>): MovedView {
  const from = isEnough(before) ? percentOf(before) : null;
  const to = percentOf(after);
  const points = Math.abs(to - (from ?? 0));
  const words =
    from === null ? "Your first strength in this section."
    : to === from ? "The same as before."
    : `${to > from ? "Up" : "Down"} ${points} ${points === 1 ? "point" : "points"}.`;
  return { section, before: from, after: to, words };
}

/** One step, the first that fits. */
function nextStep({ id, exam, isOver, rows, reviewsDue, tasks }: DoneFacts): DoneView["next"] {
  if (!isOver) return { label: "Continue", href: `/exams/${exam.slug}/practice/${id}` };
  const topic = weakTopic(rows);
  if (topic) return { label: `Read: ${topic.title}`, href: topic.href };
  if (reviewsDue > 0) return { label: `Do ${reviewsDue} ${reviewsDue === 1 ? "review" : "reviews"}`, href: pageHref(exam, "reviews") };
  if (tasks.length === 0) return { label: "Back to home", href: "/home" };
  const { type, detail, button, href } = taskView(tasks[0], exam);
  return { label: type === "read" ? `Read: ${detail}` : type === "drill" ? `Practise ${detail}` : button, href };
}

export function doneView(facts: DoneFacts): DoneView {
  const { exam, name, isReview, isOver, total, rows, strength } = facts;
  const missed = rows.filter(isMiss).length;
  const isJudged = isOver && !isReview && strength !== null;
  return {
    title: titleOf(facts),
    score: isOver && !isReview ? { right: total - missed, total } : null,
    moved: isJudged && isEnough(strength.after) ? movedOf(strength) : null,
    tooFew: isJudged && !isEnough(strength.after) ? `Answer a few more ${strength.section} questions to see a strength.` : null,
    // The title of a review session already says it.
    comesBack: missed > 0 && !(isReview && isOver) ? `${missed} ${missed === 1 ? "question" : "questions"} ${comeBack(missed)}.` : null,
    next: nextStep(facts),
    // Reviews come back by themselves.
    again: isOver && !isReview ? practiceHref(exam, name, total) : null,
    rows,
    isOver,
    total,
  };
}

// ---------- The list

export const SHOWS = ["all", "wrong", "flagged", "saved"] as const;
export type Show = (typeof SHOWS)[number];
export const SHOW_NAMES: Record<Show, string> = { all: "All", wrong: "Wrong", flagged: "Flagged", saved: "Saved" };
export const STATE_WORDS: Record<AnswerState, string> = { right: "Right", wrong: "Wrong", unknown: "Didn't know", blank: "Left blank" };

export const filterRows = (rows: readonly DoneRow[], show: Show) =>
  rows.filter((row) => show === "all" || (show === "wrong" ? isMiss(row) : show === "flagged" ? row.isFlagged : row.isSaved));
