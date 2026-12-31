// Everything the home screen knows about a learner. Sample data for one account until Supabase; everyone else gets their
// own plan and nothing invented.
import "server-only";
import { sectionSlug, type HomeExam, type HomeFacts, type HomeTask } from "@/components/home-screen/logic";
import { getExamPage } from "@/data/exams/pages";
import { addDays, type Task } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { freeDay, taskId, trackPlan } from "@/lib/planProgress";
import { readyAnswer } from "@/lib/ready";
import type { Account } from "./auth";
import { examOutcome } from "./exam-day/answers";
import { lastAccess } from "./checkout/orders";
import { mockHistory } from "./mock-exam/history";
import { unfinishedAttempt } from "./mock-exam/store";
import { progressOf, tickedIds } from "./my-plan/progress";
import { accountCheck } from "./planStore";
import { sampleReviews } from "./reviews/store";
import { SAMPLE_EMAIL, sampleMocks, sampleSections, SECOND_MOCK, THIRD_MOCK } from "./sampleMocks";

export { SAMPLE_EMAIL, sampleMocks };

type Learner = Pick<Account, "id" | "email" | "checks" | "plans">;
type Options = { state?: string; today?: string };
type Facts = Omit<HomeFacts, "exam" | "isReady">;

/** The sample learner studies this exam; with another one they are a learner like any other. */
const SAMPLE_EXAM = "b2c-commerce-developer";

const minutesFor = (questions: number) => Math.ceil(questions * PLAN_CONFIG.drillMinutesPerQuestion);
const withIds = (tasks: readonly Task[], doneCount = 0): HomeTask[] =>
  tasks.map((task, i) => ({ ...task, id: [i, task.type, task.section ?? task.n].filter((part) => part !== undefined).join("-"), isDone: i < doneCount }));
const sumMinutes = (tasks: readonly Task[]) => tasks.reduce((sum, { minutes }) => sum + minutes, 0);

/** A learner's own plan, as My plan (22) follows it, with the access they bought and the mocks they finished. */
function realFacts(account: Learner, exam: HomeExam, asked?: string): Facts {
  const page = getExamPage(exam.slug)!;
  const history = mockHistory(account, page);
  const today = asked ?? history.today;
  const until = lastAccess(account, exam.slug)?.until;
  const access = !until ? "free" : until < today ? "ended" : "full";
  // Practice isn't saved yet.
  const base = { today, access, mocks: history.finished, unfinishedSet: null, hasPractised: false, runningMock: null } as const;

  const record = Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug] : null;
  if (!record?.plan) return { ...base, timeZone: "UTC", plan: null, tasks: [], tomorrowMinutes: null, moved: null, check: accountCheck(page, account.checks[exam.slug])?.result ?? null };

  const { plan, inputs, check } = record;
  const isFree = access !== "full";
  const { days, moved } = trackPlan({ plan, progress: progressOf({ account, exam: exam.slug, sample: null }, plan), mocks: history.finished, today, isFree, config: PLAN_CONFIG });
  const dayOf = (date: string) => days.find((day) => day.date === date);
  const tomorrow = dayOf(addDays(today, 1));
  // Without full access the days hold no mocks, so none is announced.
  const [nextMock = null] = days.flatMap(({ date, tasks }) => tasks.flatMap(({ type, n, doneOn }) => (type === "mock" && n && !doneOn ? [{ n, date }] : [])));
  return {
    ...base,
    timeZone: inputs.timeZone,
    plan: { examDate: plan.examDate, isTarget: plan.isTarget, topSection: plan.topSection, nextMock },
    tasks: (dayOf(today)?.tasks ?? []).map((task) => ({ ...task, isDone: task.doneOn !== null })),
    tomorrowMinutes: tomorrow && !tomorrow.isExam ? sumMinutes(tomorrow.tasks) : null,
    moved,
    hasExamAnswer: examOutcome(account.id, exam.slug, plan.examDate) !== null,
    check: check?.result ?? null,
  };
}

// ---- The sample learner of docs/screens/SIGNED-IN.md ----

const DAY = "2027-01-14";
const FIRST_DAY = "2026-12-21";
const REST_DAY = "2027-01-13";
const EXAM_DATE = "2027-01-24";
/** A year after the first day. */
const ACCESS_OVER = "2027-12-22";
const SAMPLE_TIME_LEFT_MS = (48 * 60 + 12) * 1000;

/** Thursday 14 January. My plan (22) shows the same tasks. */
export function sampleTasks(exam: Pick<HomeExam, "sections">): [Task, Task, Task] {
  const { setup } = sampleSections(exam);
  return [
    { type: "reviews", dueCount: 6, minutes: 9 },
    { type: "drill", section: setup.name, questions: 20, minutes: minutesFor(20) },
    { type: "read", section: setup.name, topic: "Cartridge paths", href: `${setup.guideHref}#cartridge-paths`, minutes: 6 },
  ];
}

function sampleFacts(account: Learner, exam: HomeExam, state: string | undefined): Facts {
  const { setup, order } = sampleSections(exam);
  const mocks = sampleMocks(exam);
  // The same list as the reviews page (21).
  const due = sampleReviews(account.id, exam.slug, Object.fromEntries(exam.sections.map((section) => [sectionSlug(section), section.name])), DAY);
  const own = (list: readonly Task[], doneCount = 0) => withIds(list, doneCount).map((task) => (task.type === "reviews" && due.isDone ? { ...task, isDone: true } : task));
  const [planned, drill, read] = sampleTasks(exam);
  const reviews: Task = { ...planned, dueCount: due.count, minutes: due.minutes };
  const tasks = [reviews, drill, read];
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
        tasks: own(freeDay(tasks, setup.name, minutesFor)),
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
  if (isSampleLearner && !state) {
    const ticked = tickedIds({ account, exam: exam.slug, sample: null });
    own.tasks = own.tasks.map((task, i) => ({ ...task, isDone: task.isDone || ticked.has(taskId(DAY, i)) }));
  }
  // A state asked for by name shows as it is; otherwise a real unfinished mock comes first.
  const attempt = isSampleLearner && state ? null : unfinishedAttempt(account.id, exam.slug);
  const runningMock = attempt ? { id: attempt.id, n: attempt.number, endsAt: attempt.endsAt, now: Date.now() } : own.runningMock;
  return { ...own, runningMock, exam, isReady: readyAnswer(own.mocks, exam, own.today)?.isReady ?? false };
}

/** The reviews still open today: the menu's count. */
export const reviewsDue = (account: Learner, exam: HomeExam) =>
  homeFacts(account, exam).tasks.reduce((sum, { type, dueCount = 0, isDone }) => sum + (type === "reviews" && !isDone ? dueCount : 0), 0);
