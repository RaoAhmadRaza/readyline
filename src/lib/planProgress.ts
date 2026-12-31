// Following a saved plan: what is ticked, what was missed, and where missed work goes. Pure, so the server and tests share it.
import { QUESTION_BANK } from "@/config/questionBank";
import type { Weekday } from "@/components/plan/logic";
import { addDays, weekdayOf, type Plan, type PlanDay, type PlanDone, type Task } from "./planBuilder";
import type { PlanConfig } from "./planConfig";

/** `id` is the day it was planned for and its place there; it stays when the task moves. */
export type TrackedTask = Task & { id: string; doneOn: string | null };
export type TrackedDay = Omit<PlanDay, "tasks"> & { tasks: TrackedTask[] };
export type MockDone = { n: number; date: string; right: number };
export type Moved = { from: string[]; to: string };

/** Days of earlier versions of the plan, and the date on which each task was ticked. */
export type PlanProgress = { past: PlanDay[]; done: Record<string, string> };

export type PastDay = {
  date: string;
  isRest: boolean;
  isExam: boolean;
  /** Tasks finished on this day, without the mock. */
  tasks: number;
  mock: MockDone | null;
  /** Work of this day is still open, or was finished later. */
  isPart: boolean;
  /** Where that work went. Null: it isn't in the plan any more, or the plan was built again. */
  movedTo: string | null;
  isRebuilt: boolean;
};

export type TrackedPlan = {
  /** Today up to and including the exam day, with missed work in its new place. */
  days: TrackedDay[];
  /** Newest first. */
  past: PastDay[];
  moved: Moved | null;
  /** Minutes of missed work that no day before the exam has time for. */
  leftMinutes: number;
};

export const taskId = (date: string, index: number) => `${date}/${index}`;
const dateOf = (id: string) => id.slice(0, 10);

/** What a free account can do of one day: a few new questions, and practice in the weakest section instead of a mock. */
export function freeDay<T extends Task>(tasks: readonly T[], weakest: string, minutesFor: (questions: number) => number): T[] {
  let left = QUESTION_BANK.freePerDay;
  return tasks.flatMap((task): T[] => {
    if (task.type !== "drill" && task.type !== "mock") return [task];
    const questions = Math.min(task.questions ?? left, left);
    left -= questions;
    return questions > 0 ? [{ ...task, type: "drill", n: undefined, section: task.section ?? weakest, questions, minutes: minutesFor(questions) }] : [];
  });
}

/** Reviews that only fill a day with no other work: nothing is due, so the time is free. */
const isSpare = ({ type, dueCount }: Task) => type === "reviews" && !dueCount;
const isOpen = ({ doneOn }: TrackedTask) => doneOn === null;
const hasMock = ({ tasks }: { tasks: Task[] }) => tasks.some(({ type }) => type === "mock");

type TrackInput = {
  plan: Plan;
  progress: PlanProgress;
  mocks: readonly MockDone[];
  today: string;
  isFree: boolean;
  config: PlanConfig;
};

export function trackPlan({ plan, progress, mocks, today, isFree, config }: TrackInput): TrackedPlan {
  const minutesFor = (questions: number) => Math.ceil(questions * config.drillMinutesPerQuestion);
  const mockOf = (n?: number) => mocks.find((mock) => mock.n === n);
  const track = (day: PlanDay): TrackedDay => {
    const tasks = day.tasks.map((task, i): TrackedTask => {
      const id = taskId(day.date, i);
      return { ...task, id, doneOn: (task.type === "mock" ? mockOf(task.n)?.date : progress.done[id]) ?? null };
    });
    return { ...day, isToday: day.date === today, tasks: isFree ? freeDay(tasks, plan.topSection, minutesFor) : tasks };
  };
  const tracked = plan.days.map(track);
  const late = tracked.filter(({ date }) => date < today);
  const days = tracked.filter(({ date }) => date >= today);
  const earlier = progress.past.filter(({ date }) => date < plan.builtOn).map(track);

  const lastDays = addDays(plan.examDate, -config.reviewOnlyDays);
  const studyDays = days.filter(({ rest, isExam }) => !rest && !isExam);
  const workDays = studyDays.filter(({ date }) => date < lastDays);
  const freeMinutes = (day: TrackedDay) => day.minutes - day.tasks.reduce((sum, task) => sum + (isSpare(task) ? 0 : task.minutes), 0);
  const put = (day: TrackedDay, task: TrackedTask) => {
    day.tasks = [...day.tasks.filter((other) => !isSpare(other)), task];
    movedTo.set(task.id, day.date);
  };
  const movedTo = new Map<string, string>();
  let leftMinutes = 0;

  const waiting = late.flatMap(({ tasks }) => tasks.filter((task) => isOpen(task) && !isSpare(task)));
  const work: TrackedTask[] = [];
  for (const task of waiting.filter(({ type }) => type === "mock")) {
    const day = workDays.find((one) => one.minutes >= config.mockMinutes && !hasMock(one));
    if (!day) continue; // the page says that a mock no longer fits
    const isPushedOut = (other: TrackedTask) => isOpen(other) && (other.type === "read" || other.type === "drill");
    work.push(...day.tasks.filter(isPushedOut));
    day.tasks = day.tasks.filter((other) => !isPushedOut(other));
    put(day, task);
  }
  for (const task of waiting.filter(({ type }) => type === "reviews")) {
    const [day] = studyDays;
    if (!day) break;
    const same = day.tasks.find((other) => other.type === "reviews" && isOpen(other));
    movedTo.set(task.id, day.date);
    if (!same) day.tasks = [task, ...day.tasks];
    // A question that came back twice is still one review, so the larger count holds.
    else {
      const dueCount = Math.max(same.dueCount ?? 0, task.dueCount ?? 0);
      const minutes = isSpare(same) ? same.minutes : Math.ceil(dueCount * config.reviewMinutesPerQuestion);
      day.tasks = day.tasks.map((other) => (other === same ? { ...same, dueCount, minutes } : other));
    }
  }
  work.unshift(...waiting.filter(({ type }) => type === "read" || type === "drill"));
  for (const task of work) {
    // A topic takes as long as the learner gives it; a set of questions needs its own time.
    const needed = task.type === "read" ? Math.min(task.minutes, config.readMinutes) : task.minutes;
    const isFull = (day: TrackedDay) => hasMock(day) || (isFree && task.type === "drill" && day.tasks.some(({ type }) => type === "drill"));
    const day = workDays.find((one) => !isFull(one) && freeMinutes(one) >= needed);
    if (day) put(day, { ...task, minutes: Math.min(task.minutes, freeMinutes(day)) });
    // A free account gets new questions every day, so none is ever left over.
    else if (!(isFree && task.type === "drill")) leftMinutes += task.minutes;
  }

  const before = [...earlier, ...late];
  // Missed work finished today belongs to today.
  const caughtUp = before.flatMap(({ tasks }) => tasks.filter(({ doneOn }) => doneOn === today));
  if (caughtUp.length > 0 && days[0]?.date === today) days[0].tasks = [...days[0].tasks.filter((task) => !isSpare(task) || !isOpen(task)), ...caughtUp];

  const goal = (task: TrackedTask) => task.doneOn ?? movedTo.get(task.id) ?? null;
  const later = (day: TrackedDay) => day.tasks.filter((task) => (isOpen(task) ? !isSpare(task) : task.doneOn! > day.date));
  const firstGoal = (tasks: TrackedTask[]) => goal(tasks.find((task) => task.type !== "reviews" && goal(task)) ?? tasks.find(goal) ?? tasks[0]);
  const past = before.map((day): PastDay => {
    const open = later(day);
    const isDoneHere = (task: TrackedTask) => task.type !== "mock" && task.doneOn !== null;
    const own = day.tasks.filter((task) => isDoneHere(task) && task.doneOn! <= day.date).length;
    const added = before.flatMap(({ date, tasks }) => (date < day.date ? tasks.filter((task) => isDoneHere(task) && task.doneOn === day.date) : [])).length;
    return {
      date: day.date,
      isRest: day.rest,
      isExam: day.isExam,
      tasks: own + added,
      mock: mocks.find(({ date }) => date === day.date) ?? null,
      isPart: open.length > 0,
      movedTo: open.length > 0 ? firstGoal(open) : null,
      isRebuilt: day.date < plan.builtOn,
    };
  });
  const from = late.filter(({ tasks }) => tasks.some(({ id }) => movedTo.has(id)));
  const last = from.at(-1);
  return {
    days,
    past: past.toReversed(),
    moved: last ? { from: from.map(({ date }) => date), to: firstGoal(last.tasks.filter(isOpen))! } : null,
    leftMinutes,
  };
}

/** How far the time from `today` reaches when `leftMinutes` of work find no place, and the date that has room for all of it. */
export function timeShortFor(leftMinutes: number, today: string, examDate: string, minutes: Record<Weekday, number>): NonNullable<Plan["timeShort"]> {
  let has = 0;
  for (let date = today; date < examDate; date = addDays(date, 1)) has += minutes[weekdayOf(date)];
  let date = examDate;
  for (let extra = 0; extra < leftMinutes; date = addDays(date, 1)) extra += minutes[weekdayOf(date)];
  return { coveragePct: Math.min(99, Math.round((100 * has) / (has + leftMinutes))), suggestedDate: date };
}

/**
 * Before the plan is built again from today: what the builder must know, and the progress that goes with the new plan.
 * Today's work stays. `canStay` is false when today becomes a rest day or a day for reviews only: then only ticked tasks do,
 * and today is planned again beside them. A mock that isn't taken yet is planned again too, today or on a better day.
 */
export function readyToRebuild(plan: Plan, progress: PlanProgress, mocks: readonly MockDone[], today: string, canStay: boolean): { done: PlanDone; progress: PlanProgress } {
  const isInPlan = (date: string) => date >= plan.builtOn;
  const archived = [...progress.past.filter(({ date }) => !isInPlan(date)), ...plan.days.filter(({ date }) => date < today)];
  const mockDates = new Map(mocks.map(({ n, date }) => [n, date]));
  const withDone = (day: PlanDay) =>
    day.tasks.map((task, i) => ({ task, doneOn: (task.type === "mock" ? mockDates.get(task.n!) : progress.done[taskId(day.date, i)]) ?? null }));

  const old = archived.flatMap(withDone).filter(({ doneOn }) => doneOn !== null);
  const now = plan.days.filter(({ date }) => date === today).flatMap(withDone);
  const staysWhole = canStay && !now.some(({ task, doneOn }) => task.type === "mock" && !doneOn);
  // Reading ticked ahead of its day has nowhere else to stay.
  const ahead = plan.days.filter(({ date }) => date > today).flatMap(withDone).filter(({ task, doneOn }) => doneOn && task.type !== "mock");
  const stay = [...now.filter(({ doneOn }) => staysWhole || doneOn), ...ahead];

  const known = [...old, ...stay].map(({ task }) => task);
  const questions: Record<string, number> = {};
  for (const { type, section, questions: count } of known) if (type === "drill" && section) questions[section] = (questions[section] ?? 0) + (count ?? 0);
  return {
    done: {
      read: known.flatMap(({ type, href }) => (type === "read" && href ? [href] : [])),
      questions,
      minutes: old.reduce((sum, { task }) => sum + task.minutes, 0),
      today: stay.map(({ task }) => task),
      isTodayOpen: !staysWhole || now.length === 0,
    },
    progress: {
      past: archived,
      done: Object.fromEntries([
        ...Object.entries(progress.done).filter(([id]) => dateOf(id) < today),
        ...stay.flatMap(({ doneOn }, i) => (doneOn ? [[taskId(today, i), doneOn]] : [])),
      ]),
    },
  };
}
