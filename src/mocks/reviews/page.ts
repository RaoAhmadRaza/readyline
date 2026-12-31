// What the reviews page (screen 21) is told, and what its buttons do. Server only.
import "server-only";
import { todayIn } from "@/components/plan/logic";
import { sectionSlug } from "@/components/home-screen/logic";
import { dueMistakes, inListOrder, PRACTISE_AT_ONCE } from "@/components/reviews/logic";
import type { Mistake, ReviewsFacts, StartBody } from "@/components/reviews/types";
import { checkQuestions } from "@/data/checks";
import { getExamPage } from "@/data/exams/pages";
import type { ExamPageData } from "@/data/exams/types";
import { taskId } from "@/lib/planProgress";
import { sectionStrength } from "@/lib/strength";
import { savedPlan } from "@/mocks/account/plan";
import type { Account } from "@/mocks/auth";
import { homeFacts } from "@/mocks/home";
import { dayFor, isSampleLearner, mockHistory, SAMPLE_LEARNER } from "@/mocks/mock-exam/history";
import { progressOf, tickTask } from "@/mocks/my-plan/progress";
import { practiceItems } from "@/mocks/practice/bank";
import { hasChecked, isAllChecked, savedOf, type PracticeSet } from "@/mocks/practice/store";
import { score } from "@/mocks/verdict";
import { firstMiss, isSampleName, itemOf, listNow, openSample, sampleOf, startSession, type ReviewList } from "./store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;

const SAMPLE_EXAM = "b2c-commerce-developer";
const namesOf = ({ sections }: Pick<ExamPageData, "sections">) => Object.fromEntries(sections.map((section) => [sectionSlug(section), section.name]));
const timeZoneOf = (account: Learner, exam: string) => (Object.hasOwn(account.plans, exam) ? account.plans[exam].inputs.timeZone : "UTC");
const answersOf = ({ checks }: Learner, exam: string) => (Object.hasOwn(checks, exam) ? checks[exam] : {});

/**
 * A learner's own list: what they missed in the free check.
 * ponytail: misses in practice sets join when sets are stored with their dates (Supabase); the sample sets have none.
 */
function fromCheck(account: Learner, exam: ExamPageData): ReviewList {
  const timeZone = timeZoneOf(account, exam.slug);
  const sectionOf = new Map(checkQuestions(exam.slug).map(({ id, section }) => [id, section]));
  const mistakes = Object.entries(answersOf(account, exam.slug)).flatMap(([id, { correct, at }]): Mistake[] => {
    const item = itemOf(id);
    const section = sectionOf.get(id);
    if (correct || !item || !section) return [];
    return [firstMiss({ id, text: item.question.text, topic: item.key.guide.title, section }, todayIn(timeZone, Date.parse(at)))];
  });
  return { mistakes, cleared: 0 };
}

function standing(account: Learner, exam: ExamPageData) {
  if (isSampleLearner(account, exam.slug)) openSample(account.id, exam.slug, namesOf(exam));
  const sample = sampleOf(account.id, exam.slug);
  return {
    today: sample ? SAMPLE_LEARNER.today : dayFor(account, exam.slug),
    ...listNow(account.id, exam.slug, sample ?? fromCheck(account, exam)),
  };
}

/** Most marks at risk first: from the latest mocks, or else the check, or else the exam's own order. */
function sectionsOf(account: Learner, exam: ExamPageData) {
  const strength = sectionStrength(mockHistory(account, exam).finished, exam.sections).rows;
  const check = homeFacts(account, exam).check ?? [];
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
  const answered = answersOf(account, exam.slug);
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

/** Reviews still due today. Screen 20 asks after a session. */
export function dueCount(account: Learner, exam: ExamPageData) {
  const { mistakes, today } = standing(account, exam);
  return dueMistakes(mistakes, today).length;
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
  for (const { date, tasks } of record.plan.days.filter((day) => day.date <= today)) {
    tasks.forEach(({ type, dueCount: planned }, i) => {
      const id = taskId(date, i);
      const latest = progressOf(owner, record.plan, progress);
      // An earlier day with nothing due had no review to miss.
      if (type === "reviews" && !latest.done[id] && (date === today || planned)) tickTask(owner, record.plan, latest, id, today);
    });
  }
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
