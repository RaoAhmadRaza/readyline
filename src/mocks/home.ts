// Everything the home screen knows about a learner. Sample data for one account until Supabase; everyone else gets their
// own plan, practice and reviews, and nothing invented.
import "server-only";
import type { HomeExam, HomeFacts, HomeTask } from "@/components/home-screen/logic";
import { dueMistakes, reviewMinutes } from "@/components/reviews/logic";
import { getExamPage } from "@/data/exams/pages";
import { addDays, type Task } from "@/lib/planBuilder";
import { PLAN_CONFIG } from "@/lib/planConfig";
import { mocksAhead } from "@/lib/planMocks";
import { freeDay, taskId, trackPlan } from "@/lib/planProgress";
import { readyAnswer } from "@/lib/ready";
import type { Account } from "./auth";
import { examOutcome } from "./exam-day/answers";
import { lastAccess } from "./checkout/orders";
import { mockHistory } from "./mock-exam/history";
import { unfinishedAttempt } from "./mock-exam/store";
import { progressOf, tickedIds } from "./my-plan/progress";
import { accountCheck } from "./planStore";
import { hasPractised, practisedIn, unfinishedSet } from "./practice/store";
import { dueCount, planReviews, standing } from "./reviews/store";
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

/** What the learner really practised. */
function practised({ id }: Learner, exam: HomeExam): Pick<HomeFacts, "practice" | "unfinishedSet"> {
  const set = unfinishedSet(id, exam.slug);
  return { practice: practisedIn(id, exam.slug), unfinishedSet: set && { id: set.id, name: set.name, at: set.current, size: set.items.length } };
}

/** A learner's own plan, as My plan (22) follows it, with the access they bought and the mocks they finished. */
function realFacts(account: Learner, exam: HomeExam, asked?: string): Facts {
  const page = getExamPage(exam.slug)!;
  const history = mockHistory(account, page);
  const today = asked ?? history.today;
  const until = lastAccess(account, exam.slug)?.until;
  const access = !until ? "free" : until < today ? "ended" : "full";
  const base = { today, access, mocks: history.finished, hasPractised: hasPractised(account.id, exam.slug), runningMock: null, ...practised(account, exam) } as const;

  const record = Object.hasOwn(account.plans, exam.slug) ? account.plans[exam.slug] : null;
  if (!record?.plan) return { ...base, timeZone: "UTC", plan: null, tasks: [], tomorrowMinutes: null, moved: null, check: accountCheck(page, account.checks[exam.slug])?.result ?? null };

  const { plan, inputs, check } = record;
  const isFree = access !== "full";
  const { days, moved } = trackPlan({ plan, progress: progressOf({ account, exam: exam.slug, sample: null }, plan), mocks: history.finished, started: history.started, reviews: planReviews(account, page, today), today, isFree, config: PLAN_CONFIG });
  const dayOf = (date: string) => days.find((day) => day.date === date);
  const tomorrow = dayOf(addDays(today, 1));
  // Without full access the days hold no mocks, so none is announced.
  const [nextMock = null] = mocksAhead(days, history.started);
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

/** The reviews of 14 January that are left, or all of them once they are done. */
function sampleReviews(account: Learner, exam: HomeExam) {
  const { mistakes, morning, today } = standing(account, exam);
  const left = dueMistakes(mistakes, today).length;
  const count = left || dueMistakes(morning, today).length;
  return { count, minutes: reviewMinutes(count), isDone: left === 0 };
}

function sampleFacts(account: Learner, exam: HomeExam, state: string | undefined): Facts {
  const { setup, order } = sampleSections(exam);
  const mocks = sampleMocks(exam).map((mock) => ({ ...mock, attempt: `sample-${mock.n}` }));
  // The same list as the reviews page (21).
  const due = sampleReviews(account, exam);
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
    practice: {},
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
      return { ...day, unfinishedSet: { id: "sample", name: setup.name, at: 7, size: 20 } };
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
  const own = isSampleLearner ? { ...sampleFacts(account, exam, state), ...(state ? {} : practised(account, exam)) } : realFacts(account, exam, today);
  if (isSampleLearner && !state) {
    const ticked = tickedIds({ account, exam: exam.slug, sample: null });
    own.tasks = own.tasks.map((task, i) => ({ ...task, isDone: task.isDone || ticked.has(taskId(DAY, i)) }));
  }
  // A state asked for by name shows as it is; otherwise a real unfinished mock comes first.
  const attempt = isSampleLearner && state ? null : unfinishedAttempt(account.id, exam.slug);
  const runningMock = attempt ? { id: attempt.id, n: attempt.number, endsAt: attempt.endsAt, now: Date.now() } : own.runningMock;
  return { ...own, runningMock, exam, isReady: readyAnswer(own.mocks, exam, own.today)?.isReady ?? false };
}

/** The menu's count: the same as on the reviews page (21), also on a rest day. */
export const reviewsDue = dueCount;
