// What the reviews page (screen 21) is told, and what its buttons do. Server only.
import "server-only";
import { todayIn } from "@/components/plan/logic";
import { sectionSlug } from "@/components/home-screen/logic";
import { dueMistakes, dueOn, inListOrder, PRACTISE_AT_ONCE } from "@/components/reviews/logic";
import type { Mistake, ReviewsFacts, StartBody } from "@/components/reviews/types";
import { checkQuestions } from "@/data/checks";
import { getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { taskId } from "@/lib/planProgress";
import { reviewsId } from "@/lib/planReviews";
import { sectionStrength } from "@/lib/strength";
import { savedPlan } from "@/mocks/account/plan";
import type { Account } from "@/mocks/auth";
import { homeFacts } from "@/mocks/home";
import { progressOf, tickTask } from "@/mocks/my-plan/progress";
import { practiceItems } from "@/mocks/practice/bank";
import { hasChecked, isAllChecked, savedOf, type PracticeSet } from "@/mocks/practice/store";
import { score } from "@/mocks/verdict";
import { checkAnswersOf, dueCount, isSampleName, itemOf, namesOf, openSample, standing, startSession, timeZoneOf } from "./store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

const SAMPLE_EXAM = "b2c-commerce-developer";
/** Most marks at risk first: from mocks and practice, or else the check, or else the exam's own order. */
function sectionsOf(account: Learner, exam: ExamPageData) {
  const { mocks, practice, check: fromCheck } = homeFacts(account, exam);
  const strength = sectionStrength(mocks, exam.sections, practice).rows;
  const check = fromCheck ?? [];
  const atRisk = (name: string) => strength.find(({ section }) => section === name)?.marks ?? check.find(({ section }) => section === name)?.atRisk ?? 0;
  return exam.sections.map((section) => ({ slug: sectionSlug(section), name: section.name })).toSorted((a, b) => atRisk(b.name) - atRisk(a.name));
}

/** A question of this exam that can be saved. Mock questions can't. */
const savable = (exam: string, id: string) =>
  checkQuestions(exam).some((question) => question.id === id) || (exam === SAMPLE_EXAM && practiceItems.some(({ question }) => question.id === id)) ? itemOf(id) : null;

export function reviewsFacts(account: Learner, exam: ExamPageData): ReviewsFacts {
  const { today, mistakes, cleared } = standing(account, exam);
  const sectionOf = new Map(checkQuestions(exam.slug).map(({ id, section }) => [id, section]));
  const wasMissed = new Set(mistakes.map(({ id }) => id));
  const answered = checkAnswersOf(account, exam.slug);
  const isKnown = (id: string) => wasMissed.has(id) || Object.hasOwn(answered, id) || hasChecked(account.id, id);
  return {
    exam: { slug: exam.slug },
    today,
    sections: sectionsOf(account, exam),
    mistakes,
    cleared,
    saved: [...savedOf(account.id)].flatMap(([id, savedAt]) => {
      const item = savable(exam.slug, id);
      if (!item) return [];
      const { question, key } = item;
      return [
        {
          id,
          question,
          section: sectionOf.get(id) ?? question.section ?? "",
          savedAt,
          savedOn: todayIn(timeZoneOf(account, exam.slug), Date.parse(savedAt)),
          result: isKnown(id) ? score(question, key, { selected: [], dontKnow: true }) : null,
        },
      ];
    }),
  };
}

/**
 * A set of reviews is finished and nothing is left for today: ticks the plan's reviews, also the ones still open from
 * earlier days, so they don't come back. Screen 19 calls this after each checked answer.
 */
export function tickReviews(account: Learner, set: PracticeSet) {
  const exam = getExamPage(set.exam);
  if (!exam || !set.isCounted || !isAllChecked(set) || dueCount(account, exam) > 0) return;
  const { today, record, progress } = savedPlan(account, exam, null);
  if (!record) return;
  const owner = { account, exam: exam.slug, sample: null };
  const tick = (id: string) => tickTask(owner, record.plan, progressOf(owner, record.plan, progress), id, today);
  const [oldest = today] = standing(account, exam).morning.map(dueOn).toSorted();
  const days = record.plan.days.filter(({ date }) => date <= today);
  for (const { date, tasks } of days) {
    tasks.forEach(({ type, dueCount: planned }, i) => {
      const id = taskId(date, i);
      // On an earlier day, only what was really due was missed.
      if (type === "reviews" && !progressOf(owner, record.plan, progress).done[id] && (date === today || (planned && date >= oldest))) tick(id);
    });
  }
  if (!days.some(({ date, tasks }) => date === today && tasks.some(({ type }) => type === "reviews"))) tick(reviewsId(today));
}

/** The new set's address, or null when nothing is left to do. */
export function startReviews(account: Learner, exam: ExamPageData, body: StartBody): string | null {
  const { today, mistakes, practisedOn } = standing(account, exam);
  let chosen: Mistake[];
  let name = "Reviews";
  if (body.from === "due") {
    chosen = dueMistakes(mistakes, today).slice(0, body.limit);
  } else {
    const all = sectionsOf(account, exam);
    const sections = all.filter(({ slug }) => !body.section || slug === body.section);
    name = body.section && sections[0] ? sections[0].name : "Your mistakes";
    // Pressed again today, it goes on with the ones that weren't practised yet.
    const isDoneToday = ({ id }: Mistake) => Number(practisedOn.get(id) === today);
    chosen = inListOrder({ sections, mistakes }).toSorted((a, b) => isDoneToday(a) - isDoneToday(b)).slice(0, PRACTISE_AT_ONCE);
  }
  if (chosen.length === 0) return null;
  const { id } = startSession(account.id, exam.slug, chosen, { name, isReview: body.from === "due", on: today });
  return `/exams/${exam.slug}/practice/${id}`;
}

/** `savedAt: null` removes it. False when this exam has no such question. */
export function setSaved(accountId: string, exam: string, id: string, savedAt: string | null) {
  if (!savable(exam, id)) return false;
  if (savedAt === null) savedOf(accountId).delete(id);
  else savedOf(accountId).set(id, savedAt);
  return true;
}

// ---- One sample for each state: ?sample=<name>, on a development server only ----

const SLOW_MS = 3000;
const holder = globalThis as typeof globalThis & { __rlReviewsFailed?: Set<string> };
/** Accounts that already saw "failed" fail. */
const failedOnce = (holder.__rlReviewsFailed ??= new Set());

export async function loadReviews(account: Learner, exam: ExamPageData, sample: unknown): Promise<ReviewsFacts> {
  if (process.env.NODE_ENV !== "production" && exam.slug === SAMPLE_EXAM && isSampleName(sample)) {
    openSample(account.id, exam.slug, namesOf(exam), sample);
    if (sample === "slow") await new Promise((resolve) => setTimeout(resolve, SLOW_MS));
    if (sample === "failed" && !failedOnce.has(account.id)) {
      failedOnce.add(account.id);
      throw new Error("Sample: the reviews could not be read.");
    }
  }
  return reviewsFacts(account, exam);
}
