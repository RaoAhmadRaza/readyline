// What "Choose practice" (screen 18) knows about a learner, and starting a set. Server only.
import "server-only";
import { sectionSlug } from "@/components/home-screen/logic";
import { guideFor } from "@/components/guide/load";
import { bankSize, sectionRows, setLength } from "@/components/practice-start/logic";
import { SIZES, type Again, type PracticeChoice, type StartFacts } from "@/components/practice-start/types";
import { reviewMinutes } from "@/components/reviews/logic";
import { getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import type { Account } from "@/mocks/auth";
import { homeFacts, SAMPLE_EMAIL } from "@/mocks/home";
import { reviewsFacts } from "@/mocks/reviews/page";
import { dueCount } from "@/mocks/reviews/store";
import { practiceItems } from "./bank";
import { freeLeftOf, hasQuestions, newSet, setsOf, unfinishedSet, type PracticeSet } from "./store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

/** `?sample=<name>` shows one state to the sample learner, on a development server only. */
const SAMPLES = ["new", "free", "limit", "seen", "continue"];
/** Made up, apart from Setup's "9 new of 22" in the screen's file. By section slug. */
const SAMPLE_SEEN: Record<string, number> = { "application-development": 42, "data-management": 19, "work-with-a-b2c-site": 9, setup: 13 };
const SAMPLE_FREE_LEFT = 4;

const answeredIn = (set: PracticeSet) => Object.keys(set.given).length;
const sumAnswered = (sets: PracticeSet[]) => sets.reduce((sum, set) => sum + answeredIn(set), 0);

/** The sample's unfinished set: Setup, on question 7 of 20. */
function sampleUnfinished(account: Learner, exam: ExamPageData) {
  const name = exam.sections.find((section) => sectionSlug(section) === "setup")!.name;
  const set = newSet(account.id, { exam: exam.slug, name, isMixed: false, style: "practice", size: 20 });
  for (let n = 1; n < 7; n += 1) set.given[n] = { selected: set.items[n - 1].key.correctOptionIds, dontKnow: false };
  set.current = 7;
  set.startedOn = undefined; // it was there already: SAMPLE_SEEN and today's free questions don't count it again
  return set;
}

function againOf(set: PracticeSet, account: Learner, exam: ExamPageData): Again | null {
  const section = exam.sections.find(({ name }) => name === set.name);
  // Started from "All mistakes" (21): of one section, or of all.
  if (set.isCounted) {
    const isLeft = reviewsFacts(account, exam).mistakes.some((mistake) => !section || mistake.section === section.name);
    return isLeft ? { from: "mistakes", ...(section && { section: sectionSlug(section) }) } : null;
  }
  const size = SIZES.find((n) => n === set.items.length) ?? SIZES[0];
  return { section: section ? sectionSlug(section) : "all", topic: null, size, mode: set.style };
}

const unfinishedFacts = (set: PracticeSet, account: Learner, exam: ExamPageData): StartFacts["unfinished"] => ({
  id: set.id,
  name: set.name,
  at: set.current,
  total: set.items.length,
  again: againOf(set, account, exam),
});

export function startFacts(account: Learner, exam: ExamPageData, asked?: string): StartFacts {
  const isSampleLearner = hasQuestions(exam.slug) && account.email === SAMPLE_EMAIL;
  const sample = isSampleLearner && asked && SAMPLES.includes(asked) ? asked : null;
  const home = homeFacts(account, exam, { state: sample === "new" ? "first" : sample === "free" || sample === "limit" ? "free" : undefined });
  const sets = setsOf(account.id).filter((set) => set.exam === exam.slug);

  const seen = Object.fromEntries(
    exam.sections.map((section) => {
      const answered = sumAnswered(sets.filter(({ name, startedOn }) => startedOn && name === section.name));
      const before = isSampleLearner ? (SAMPLE_SEEN[sectionSlug(section)] ?? 0) : 0;
      const isAllSeen = sample === "seen" && sectionSlug(section) === "setup";
      return [section.name, sample === "new" ? 0 : isAllSeen ? bankSize(section.weight) : before + answered];
    }),
  );
  const topics = Object.fromEntries(
    (guideFor(exam.slug)?.sections ?? []).map((section) => [section.section, section.topics.filter(({ status }) => status === "published").map(({ id, title }) => ({ id, title }))]),
  );

  const due = sample ? (home.tasks.find(({ type, isDone }) => type === "reviews" && !isDone)?.dueCount ?? 0) : dueCount(account, exam);
  let unfinished = unfinishedSet(account.id, exam.slug);
  if (sample && sample !== "continue") unfinished = null;
  if (sample === "continue") unfinished ??= sampleUnfinished(account, exam);

  return {
    exam: { slug: exam.slug, guideHref: exam.guideHref },
    hasQuestions: hasQuestions(exam.slug) && practiceItems.length > 0,
    rows: sectionRows({ sections: exam.sections, mocks: home.mocks, practice: home.practice, check: home.check, seen, topics }),
    freeLeft: home.access === "full" ? null : sample === "limit" ? 0 : sample === "free" ? SAMPLE_FREE_LEFT : freeLeftOf(account.id, exam.slug),
    reviews: due > 0 ? { count: due, minutes: reviewMinutes(due) } : null,
    unfinished: unfinished ? unfinishedFacts(unfinished, account, exam) : null,
  };
}

export type Started = { url: string } | { refused: "unknown" | "bad" | "limit" };

/** The body of a start, checked. The free limit is applied here, whatever the page offered. */
export function startSet(account: Learner, { exam: slug, section, size, mode }: Record<string, unknown>): Started {
  const exam = typeof slug === "string" ? getExamPage(slug) : undefined;
  if (!exam || !hasQuestions(exam.slug)) return { refused: "unknown" };
  const chosen = exam.sections.find((candidate) => sectionSlug(candidate) === section);
  const isSize = typeof size === "number" && Number.isInteger(size) && size >= 1 && size <= SIZES.at(-1)!;
  if ((!chosen && section !== "all") || !isSize || (mode !== "practice" && mode !== "exam")) return { refused: "bad" };

  const freeLeft = homeFacts(account, exam).access === "full" ? null : freeLeftOf(account.id, exam.slug);
  if (freeLeft === 0) return { refused: "limit" };

  // The samples can't be picked by section or topic yet, so the set is only named after the choice.
  const set = newSet(account.id, { exam: exam.slug, name: chosen?.name ?? "All sections", isMixed: !chosen, style: mode, size: setLength(size as PracticeChoice["size"], freeLeft) });
  return { url: `/exams/${exam.slug}/practice/${set.id}` };
}
