// Which state the home screen is in, and its words. Pure, so the tests check them without a browser.
import type { MockResult, SectionScores } from "@/lib/strength";
import type { Task } from "@/lib/planBuilder";
import type { ExamPageData } from "@/data/exams/types";

export type HomeTask = Task & { id: string; isDone: boolean };
export type HomeExam = Pick<ExamPageData, "slug" | "shortName" | "sections" | "readyScore">;

/** Everything home knows about the learner. src/mocks/home.ts fills it in. */
export type HomeFacts = {
  /** ISO date in the learner's time zone. */
  today: string;
  timeZone: string;
  exam: HomeExam;
  /** `isTarget`: no exam date chosen, so the date is the plan's own. */
  plan: { examDate: string; isTarget: boolean; topSection: string; nextMock: { n: number; date: string } | null } | null;
  tasks: HomeTask[];
  /** Null when the plan has no tomorrow. */
  tomorrowMinutes: number | null;
  /** Finished mocks, oldest first. */
  mocks: (MockResult & { attempt: string })[];
  /** Finished practice. */
  practice: SectionScores;
  runningMock: { id: string; n: number; endsAt: number; now: number } | null;
  /** `name`: its section, or what it is made of. */
  unfinishedSet: { id: string; name: string; at: number; size: number } | null;
  moved: { from: string[]; to: string } | null;
  /** Marks at risk from the free check. */
  check: { section: string; atRisk: number }[] | null;
  hasPractised: boolean;
  /** They told us how the exam of this plan went (29), so home doesn't ask again. */
  hasExamAnswer?: boolean;
  isReady: boolean;
  access: "free" | "full" | "ended";
};

export type HomeState =
  | "mock" | "exam-day" | "after" | "after-closed" | "ended" | "no-plan" | "ready" | "first" | "rest" | "done" | "today";

export const FIRST_SET = { questions: 10, minutes: 15 };

const DAY_MS = 86_400_000;
const daysTo = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(iso)).replace(",", "");
export const dayName = (iso: string) => format(iso, { weekday: "long" });
/** "Thursday 14 January" */
export const longDay = (iso: string) => format(iso, { weekday: "long", day: "numeric", month: "long" });
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** What the "closed" cookie holds: the last card closed on this device. */
export const examQuestionId = (examDate: string) => `exam-${examDate}`;
export const movedId = ({ from }: NonNullable<HomeFacts["moved"]>) => `moved-${from.at(-1)}`;

/** The first one that fits. */
export function homeState(facts: HomeFacts, closedId?: string): HomeState {
  const { plan, today, tasks } = facts;
  if (facts.runningMock) return "mock";
  if (plan && !plan.isTarget && today === plan.examDate) return "exam-day";
  if (plan && today > plan.examDate) return plan.isTarget || facts.hasExamAnswer || closedId === examQuestionId(plan.examDate) ? "after-closed" : "after";
  if (facts.access === "ended") return "ended";
  if (!plan) return "no-plan";
  if (facts.isReady) return "ready";
  const hasReviews = tasks.some(({ type, dueCount }) => type === "reviews" && dueCount); // from the free check
  if (!facts.hasPractised && facts.mocks.length === 0 && !hasReviews) return "first";
  if (tasks.length === 0) return "rest";
  return tasks.every(({ isDone }) => isDone) ? "done" : "today";
}

/** Without a plan there is no exam date and no time zone to name a day in. */
export function headerLine({ plan, today }: HomeFacts): { date: string; rest: string | null } | null {
  if (!plan) return null;
  const { examDate, isTarget } = plan;
  const days = daysTo(today, examDate);
  const rest =
    days < 0 ? null
    : isTarget ? `Working towards ${format(examDate, { day: "numeric", month: "long" })}`
    : days === 0 ? "Your exam is today"
    : `${plural(days, "day")} to your exam`;
  return { date: longDay(today), rest };
}

const minutesOf = (tasks: readonly HomeTask[]) => tasks.reduce((sum, { minutes }) => sum + minutes, 0);

export function todayTitle(tasks: readonly HomeTask[]) {
  const open = tasks.filter(({ isDone }) => !isDone);
  if (open.length === 0) return "Done for today.";
  return `${plural(minutesOf(open), "minute")}${open.length < tasks.length ? " left" : ""} today.`;
}

export const tomorrowLine = (minutes: number | null) =>
  minutes === null ? null : minutes === 0 ? "Tomorrow: a rest day." : `Tomorrow: ${plural(minutes, "minute")}.`;

/** Without an exam date the plan works towards its own, so no exam has passed. */
export const passedWords = (isTarget: boolean) =>
  isTarget ? { title: "Your target date has passed.", action: "Choose a new date" } : { title: "Your exam date has passed.", action: "Change my exam date" };

export function movedLine({ from, to }: NonNullable<HomeFacts["moved"]>) {
  const goal = daysTo(from[0], to) < 7 ? dayName(to) : longDay(to);
  return from.length === 1 ? `We moved ${dayName(from[0])}'s work to ${goal}.` : `We moved ${from.length} days of work to the days ahead.`;
}

/** The section's name in addresses: its guide page's, or made from its name when the guide has none yet. */
export function sectionSlug({ name, guideHref }: { name: string; guideHref: string }) {
  const [, page] = guideHref.split("/guide/");
  return page ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function practiceHref(exam: HomeExam, section?: string, size?: number) {
  const found = exam.sections.find(({ name }) => name === section);
  const query = new URLSearchParams({ ...(found ? { section: sectionSlug(found) } : {}), ...(size ? { size: String(size) } : {}) });
  return `/exams/${exam.slug}/practice${query.size > 0 ? `?${query}` : ""}`;
}
/** A practice set's own page. */
export const setHref = (exam: HomeExam, id: string) => `/exams/${exam.slug}/practice/${id}`;
export const resultHref = (exam: HomeExam, { attempt }: HomeFacts["mocks"][number]) => `/exams/${exam.slug}/mocks/${attempt}/result`;
export const pageHref = (exam: HomeExam, page: "reviews" | "mocks" | "exam-day" | "my-plan") => `/exams/${exam.slug}/${page}`;

export type TaskView = { id: string; type: Task["type"]; isDone: boolean; name: string; detail: string; minutes: number; button: string; href: string };

export function taskView(task: HomeTask, exam: HomeExam): TaskView {
  const { id, type, isDone, minutes } = task;
  const base = { id, type, isDone, minutes };
  switch (type) {
    case "reviews":
      return { ...base, name: "Reviews", detail: task.dueCount ? plural(task.dueCount, "question") : "Reviews only, nothing new", button: "Start reviews", href: pageHref(exam, "reviews") };
    case "drill":
      return { ...base, name: "Practise", detail: `${task.questions} ${task.section} questions`, button: "Start practice", href: practiceHref(exam, task.section, task.questions) };
    case "read":
      return { ...base, name: "Read", detail: task.topic ?? "", button: "Start reading", href: task.href ?? `/exams/${exam.slug}/guide` };
    case "mock":
      return { ...base, name: `Mock ${task.n}`, detail: "60 questions, timed", button: `Go to mock ${task.n}`, href: pageHref(exam, "mocks") };
  }
}

export const aboutMarks = (marks: number) => `about ${plural(marks, "mark")}`;

/** "From mocks 2 and 3.", "From mock 1 and your practice." */
export function sourceLine(from: readonly number[], hasPractice: boolean) {
  const mocks = from.length > 0 && `mock${from.length > 1 ? "s" : ""} ${from.join(hasPractice ? ", " : " and ")}`;
  return `From ${[mocks, hasPractice && "your practice"].filter(Boolean).join(" and ")}.`;
}

