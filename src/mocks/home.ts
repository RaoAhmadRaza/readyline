// Everything the home screen knows about a learner. Sample data for one account until Supabase; everyone else gets their
// own plan and nothing invented.
import "server-only";
import { todayIn } from "@/components/plan/logic";
import { sectionSlug, type HomeExam, type HomeFacts, type HomeTask } from "@/components/home-screen/logic";
import { QUESTION_BANK } from "@/config/questionBank";
import { getExamPage } from "@/data/exams/pages";
import { addDays, type Task } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { readyAnswer } from "@/lib/ready";
import type { MockResult } from "@/lib/strength";
import type { Account } from "./auth";
import { examOutcome } from "./exam-day/answers";
import { unfinishedAttempt } from "./mock-exam/store";
import { accountCheck } from "./planStore";
import { sampleReviews } from "./reviews/store";

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;
type Options = { state?: string; today?: string };
type Facts = Omit<HomeFacts, "exam" | "isReady">;

/** The sample learner studies this exam; with another one they are a learner like any other. */
const SAMPLE_EXAM = "b2c-commerce-developer";
export const SAMPLE_EMAIL = "ahmed@gmail.com";

const minutesFor = (questions: number) => Math.ceil(questions * PLAN_CONFIG.drillMinutesPerQuestion);
const withIds = (tasks: readonly Task[], doneCount = 0): HomeTask[] =>
  tasks.map((task, i) => ({ ...task, id: [i, task.type, task.section ?? task.n].filter((part) => part !== undefined).join("-"), isDone: i < doneCount }));
const sumMinutes = (tasks: readonly Task[]) => tasks.reduce((sum, { minutes }) => sum + minutes, 0);

/** What a free account can do of one day: a few new questions, and practice in the weakest section instead of a mock. */
function freeDay(tasks: readonly Task[], weakest: string): Task[] {
  let left = QUESTION_BANK.freePerDay;
  return tasks.flatMap((task): Task[] => {
    if (task.type !== "drill" && task.type !== "mock") return [task];
    const questions = Math.min(task.questions ?? left, left);
    left -= questions;
    return questions > 0 ? [{ type: "drill", section: task.section ?? weakest, questions, minutes: minutesFor(questions) }] : [];
  });
}

/** A learner's own plan. Practice, mocks and payment aren't saved yet, so nothing is done and access is free. */
function realFacts(account: Learner, exam: HomeExam, today?: string): Facts {
  const record = Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug] : null;
  const nothingYet = { mocks: [], unfinishedSet: null, moved: null, hasPractised: false, access: "free" as const };
  if (!record?.plan) return { ...nothingYet, today: today ?? todayIn("UTC"), timeZone: "UTC", plan: null, tasks: [], tomorrowMinutes: null, runningMock: null, check: accountCheck(getExamPage(exam.slug)!, account.checks[exam.slug])?.result ?? null };

  const { plan, inputs, check } = record;
  const { timeZone } = inputs;
  const now = today ?? todayIn(timeZone);
  const dayOf = (date: string) => plan.days.find((day) => day.date === date);
  const tomorrow = dayOf(addDays(now, 1));
  return {
    ...nothingYet,
    today: now,
    timeZone,
    // Mocks need full access, so none is announced.
    plan: { examDate: plan.examDate, isTarget: plan.isTarget, topSection: plan.topSection, nextMock: null },
    tasks: withIds(freeDay(dayOf(now)?.tasks ?? [], plan.topSection)),
    tomorrowMinutes: tomorrow && !tomorrow.isExam ? sumMinutes(freeDay(tomorrow.tasks, plan.topSection)) : null,
    hasExamAnswer: examOutcome(account.id, exam.slug, plan.examDate) !== null,
    runningMock: null,
    check: check?.result ?? null,
  };
}

// ---- The sample learner of docs/screens/SIGNED-IN.md ----

const DAY = "2027-01-14";
const FIRST_DAY = "2026-12-21";
const REST_DAY = "2027-01-13";
const SECOND_MOCK = "2027-01-16";
const THIRD_MOCK = "2027-01-17";
const EXAM_DATE = "2027-01-24";
/** A year after the first day. */
const ACCESS_OVER = "2027-12-22";
const SAMPLE_TIME_LEFT_MS = (48 * 60 + 12) * 1000;
/** Right answers in each section, in the order of SIZES. */
const RESULTS = [
  { n: 1, date: "2027-01-10", rights: [26, 10, 4, 6] },
  { n: 2, date: SECOND_MOCK, rights: [26, 11, 4, 6] },
  { n: 3, date: THIRD_MOCK, rights: [27, 11, 6, 6] },
];

/** Section names come from the exam's data, matched by their address, so a rename can't break the sample. */
function sampleSections(exam: Pick<HomeExam, "sections">) {
  const setup = exam.sections.find((section) => sectionSlug(section) === "setup") ?? exam.sections.at(-1)!;
  // Sections run from the largest to the smallest; the table above lists Setup before the B2C site.
  const others = exam.sections.filter(({ name }) => name !== setup.name);
  return { setup, order: [...others.slice(0, 2), setup, ...others.slice(2)] };
}

/** The sample learner's three mocks, oldest first. The mock result (26) shows the same ones. */
export function sampleMocks(exam: Pick<HomeExam, "sections">, results: readonly { n: number; date: string; rights: number[] }[] = RESULTS): MockResult[] {
  const { order } = sampleSections(exam);
  return results.map(({ n, date, rights }) => ({
    n,
    date,
    repeated: 0,
    right: rights.reduce((sum, right) => sum + right, 0),
    sections: Object.fromEntries(rights.map((right, i) => [order[i].name, { right, of: order[i].approx }])),
  }));
}

function sampleFacts(account: Learner, exam: HomeExam, state: string | undefined): Facts {
  const { setup, order } = sampleSections(exam);
  const mocks = sampleMocks(exam);
  // The same list as the reviews page (21).
  const due = sampleReviews(account.id, exam.slug, Object.fromEntries(exam.sections.map((section) => [sectionSlug(section), section.name])), DAY);
  const own = (list: readonly Task[], doneCount = 0) => withIds(list, doneCount).map((task) => (task.type === "reviews" && due.isDone ? { ...task, isDone: true } : task));
  const reviews: Task = { type: "reviews", dueCount: due.count, minutes: due.minutes };
  const read: Task = { type: "read", section: setup.name, topic: "Cartridge paths", href: `${setup.guideHref}#cartridge-paths`, minutes: 6 };
  const drill = (questions: number): Task => ({ type: "drill", section: setup.name, questions, minutes: minutesFor(questions) });
  const tasks = [reviews, drill(20), read];
  const plan = { examDate: EXAM_DATE, isTarget: false, topSection: setup.name, nextMock: { n: 2, date: SECOND_MOCK } };
  const day: Facts = {
    today: DAY,
    timeZone: "UTC",
    plan,
    tasks: own(tasks),
    tomorrowMinutes: 30,
    mocks: mocks.slice(0, 1),
    runningMock: null,
    unfinishedSet: null,
    moved: null,
    check: null,
    hasPractised: true,
    access: "full",
  };
  const running = (left: number) => {
    const now = Date.now();
    return { ...day, today: SECOND_MOCK, tasks: [], runningMock: { id: "sample", n: 2, now, endsAt: now + left } };
  };
  const late = { ...day, plan: { ...plan, nextMock: null }, tasks: [], tomorrowMinutes: null, mocks };

  switch (state) {
    case "progress":
      return { ...day, tasks: own(tasks, 1) };
    case "done":
      return { ...day, tasks: own(tasks, tasks.length) };
    case "free":
      return {
        ...day,
        access: "free",
        mocks: [],
        plan: { ...plan, nextMock: null },
        tasks: own(freeDay(tasks, setup.name)),
        check: order.map(({ name, approx }, i) => ({ section: name, atRisk: approx * [0.25, 0.5, 0.5, 0][i] })).toSorted((a, b) => b.atRisk - a.atRisk),
      };
    case "missed":
      return { ...day, moved: { from: ["2027-01-12"], to: SECOND_MOCK } };
    case "unfinished":
      return { ...day, unfinishedSet: { id: "sample", section: setup.name, at: 7, size: 20 } };
    case "rest":
      return { ...day, today: REST_DAY, tasks: [], tomorrowMinutes: 45 };
    case "first":
      return { ...day, today: FIRST_DAY, plan: { ...plan, nextMock: null }, tasks: [], mocks: [], hasPractised: false };
    case "ready":
      return { ...late, today: THIRD_MOCK, tasks: own([reviews]), tomorrowMinutes: 30 };
    case "mock":
      return running(SAMPLE_TIME_LEFT_MS);
    case "mock-ended":
      return running(0);
    case "exam-day":
      return { ...late, today: EXAM_DATE };
    case "after":
      return { ...late, today: addDays(EXAM_DATE, 1) };
    case "no-plan":
      return { ...day, plan: null, tasks: [], tomorrowMinutes: null };
    case "ended":
      return { ...late, today: ACCESS_OVER, plan: null, access: "ended" };
    default:
      return day;
  }
}

export const SAMPLE_STATES = [
  "day", "progress", "free", "missed", "unfinished", "done", "rest", "first", "ready", "mock", "mock-ended", "exam-day", "after", "no-plan", "ended",
];

/** Never on a production build: a real person may own that address. */
const isSample = ({ email }: Pick<Account, "email">, exam: HomeExam) =>
  process.env.NODE_ENV !== "production" && email === SAMPLE_EMAIL && exam.slug === SAMPLE_EXAM;

/** `state` shows one of SAMPLE_STATES: the sample learner only, and never on a production build. */
export function homeFacts(account: Learner, exam: HomeExam, { state, today }: Options = {}): HomeFacts {
  const isSampleLearner = isSample(account, exam);
  const own = isSampleLearner ? sampleFacts(account, exam, state) : realFacts(account, exam, today);
  // A state asked for by name shows as it is; otherwise a real unfinished mock comes first.
  const attempt = isSampleLearner && state ? null : unfinishedAttempt(account.id, exam.slug);
  const runningMock = attempt ? { id: attempt.id, n: attempt.number, endsAt: attempt.endsAt, now: Date.now() } : own.runningMock;
  return { ...own, runningMock, exam, isReady: readyAnswer(own.mocks, exam, own.today)?.isReady ?? false };
}

/** The reviews still open today: the menu's count. */
export const reviewsDue = (account: Learner, exam: HomeExam) =>
  homeFacts(account, exam).tasks.reduce((sum, { type, dueCount = 0, isDone }) => sum + (type === "reviews" && !isDone ? dueCount : 0), 0);
