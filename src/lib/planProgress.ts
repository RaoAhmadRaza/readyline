// Following a saved plan: what is ticked, what was missed, and where missed work goes. Pure, so the server and tests share it.
import { QUESTION_BANK } from "@/config/questionBank";
import type { Weekday } from "@/components/plan/logic";
import { addDays, reviewsByDate, weekdayOf, type Plan, type PlanDay, type PlanDone, type Task } from "./planBuilder";
import { PLAN_CONFIG, type PlanConfig } from "./planConfig";
import { isToNumber, mockPlaces, takenMocks, taskId, tasksOf } from "./planMocks";
import { isOpen, isSpare, minutesOf, reviewsId, withReviews, type ReviewList } from "./planReviews";

export { taskId };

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

const hasMock = ({ tasks }: { tasks: Task[] }) => tasks.some(({ type }) => type === "mock");

/**
 * Ten new questions on every study day before the last ones, for as long as the plan has questions: what one day is cut by
 * comes on a later one.
 */
function freeDays(days: readonly TrackedDay[], topSection: string, lastDays: string, minutesFor: (questions: number) => number, done: PlanProgress["done"]): TrackedDay[] {
  const cut = new Map<string, number>();
  const count = (tasks: readonly Task[], sign: 1 | -1) => {
    for (const { type, section, questions = 0 } of tasks) if (type === "drill" && section) cut.set(section, (cut.get(section) ?? 0) + sign * questions);
  };
  return days.map((day) => {
    const tasks = freeDay(day.tasks, topSection, minutesFor);
    count(day.tasks, 1);
    count(tasks, -1);
    const [section, left] = [...cut].toSorted((a, b) => b[1] - a[1])[0] ?? ["", 0];
    const questions = Math.min(left, QUESTION_BANK.freePerDay);
    const isFull = minutesOf(tasks) + minutesFor(questions) > day.minutes || tasks.some(({ type }) => type === "drill");
    if (questions <= 0 || isFull || day.date >= lastDays) return { ...day, tasks };
    const id = `${day.date}/practice`;
    const drill: TrackedTask = { type: "drill", section, questions, minutes: minutesFor(questions), id, doneOn: done[id] ?? null };
    count([drill], -1);
    return { ...day, tasks: [...tasks.filter((task) => !isSpare(task)), drill] };
  });
}

type TrackInput = {
  plan: Plan;
  progress: PlanProgress;
  mocks: readonly MockDone[];
  /** Mocks begun, finished or not. */
  started?: number;
  /** Without it, the plan's own counts stay. */
  reviews?: ReviewList;
  today: string;
  isFree: boolean;
  config: PlanConfig;
};

export function trackPlan({ plan, progress, mocks, started = mocks.length, reviews, today, isFree, config }: TrackInput): TrackedPlan {
  const minutesFor = (questions: number) => Math.ceil(questions * config.drillMinutesPerQuestion);
  const lastDays = addDays(plan.examDate, -config.reviewOnlyDays);
  const taken = takenMocks(mocks, started, today);
  const places = mockPlaces(plan, taken, Math.max(0, config.mocks - started));
  /** Without mocks in the plan, a mock's day holds practice, which has a tick of its own. */
  const freeTask = (date: string) => (task: Task, i: number): TrackedTask => {
    const id = taskId(date, i);
    return { ...task, id, doneOn: progress.done[id] ?? (task.type === "mock" && mocks.some((mock) => mock.date === date) ? date : null) };
  };
  const track = (day: PlanDay): TrackedDay => {
    const isToday = day.date === today;
    const tasks = isFree ? day.tasks.map(freeTask(day.date)) : tasksOf(day, progress.done, mocks, places);
    const id = reviewsId(day.date);
    const doneOn = isToday ? undefined : progress.done[id];
    return { ...day, isToday, tasks: doneOn ? [{ type: "reviews", minutes: 0, id, doneOn }, ...tasks] : tasks };
  };
  const asPlanned = (days: TrackedDay[]) => (isFree ? freeDays(days, plan.topSection, lastDays, minutesFor, progress.done) : days);
  const tracked = asPlanned(plan.days.map(track));
  const late = tracked.filter(({ date }) => date < today);
  const days = tracked.filter(({ date }) => date >= today);
  const earlier = asPlanned(progress.past.filter(({ date }) => date < plan.builtOn).map(track));

  const studyDays = days.filter(({ rest, isExam }) => !rest && !isExam);
  const workDays = studyDays.filter(({ date }) => date < lastDays);
  const freeMinutes = (day: TrackedDay) => day.minutes - minutesOf(day.tasks);
  const put = (day: TrackedDay, task: TrackedTask) => {
    day.tasks = [...day.tasks.filter((other) => !isSpare(other)), task];
    movedTo.set(task.id, day.date);
  };
  const movedTo = new Map<string, string>();
  const work: TrackedTask[] = [];
  let leftMinutes = 0;

  const [first] = days;
  if (!isFree && first?.isToday && !first.isExam) {
    const planned = new Set([...places.values()].map((place) => (typeof place === "string" ? null : place.n)));
    for (const { n, isRunning } of taken.filter((mock) => mock.date === today && !planned.has(mock.n))) {
      first.tasks = [...first.tasks.filter((task) => !isSpare(task)), { type: "mock", n, minutes: config.mockMinutes, id: `${today}/mock-${n}`, doneOn: isRunning ? null : today }];
      first.rest = false;
    }
  }

  const waiting = late.flatMap(({ tasks }) => tasks.filter((task) => isOpen(task) && !isSpare(task)));
  for (const task of waiting.filter(isToNumber)) {
    const day = workDays.find((one) => one.minutes >= config.mockMinutes && !hasMock(one));
    if (!day) continue; // the page says that a mock no longer fits
    const isPushedOut = (other: TrackedTask) => isOpen(other) && (other.type === "read" || other.type === "drill");
    work.push(...day.tasks.filter(isPushedOut));
    day.tasks = day.tasks.filter((other) => !isPushedOut(other));
    put(day, task);
  }
  // In the order of their days, whichever mock each day was planned for.
  let n = started;
  for (const day of days) day.tasks = day.tasks.map((task) => (isToNumber(task) ? { ...task, n: (n += 1) } : task));

  const missed = waiting.filter(({ type }) => type === "reviews");
  if (reviews) {
    const isStudyDay = (date: string) => studyDays.some((day) => day.date === date);
    const due = reviewsByDate(reviews.waiting, { from: today, end: plan.examDate, gaps: config.reviewOffsets, isStudyDay });
    for (const day of studyDays) {
      const { tasks, pushedOut } = withReviews(day, { due: due.get(day.date) ?? 0, dueThisMorning: day.isToday ? reviews.dueThisMorning : 0, isLight: day.date >= lastDays, config });
      day.tasks = tasks;
      work.push(...pushedOut);
    }
    // Before the oldest one that waits, nothing was due after all.
    const [oldest = today] = reviews.waiting.map(({ last, step }) => addDays(last, config.reviewOffsets[step])).toSorted();
    for (const day of late.filter(({ date }) => date < oldest)) day.tasks = day.tasks.filter((task) => !missed.includes(task));
    for (const { id } of missed) if (dateOf(id) >= oldest && studyDays[0]) movedTo.set(id, studyDays[0].date);
  } else {
    for (const task of missed) {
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
  }
  // A mock's day that isn't needed any more has time for other work.
  for (const day of studyDays) if (day.tasks.length === 0) day.tasks = [{ type: "reviews", dueCount: 0, minutes: day.minutes, id: reviewsId(day.date), doneOn: null }];

  work.unshift(...waiting.filter(({ type }) => type === "read" || type === "drill"));
  for (const task of work) {
    const isFull = (day: TrackedDay) => hasMock(day) || (isFree && task.type === "drill" && day.tasks.some(({ type }) => type === "drill"));
    const day = workDays.find((one) => !isFull(one) && freeMinutes(one) >= task.minutes);
    if (day) put(day, task);
    // A free account gets new questions every day, so none is ever left over.
    else if (!(isFree && task.type === "drill")) leftMinutes += task.minutes;
  }

  const before = [...earlier, ...late];
  // Missed work finished today belongs to today.
  const caughtUp = before.flatMap(({ tasks }) => tasks.filter(({ type, doneOn }) => doneOn === today && !(reviews && type === "reviews")));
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
export function readyToRebuild(
  plan: Plan,
  progress: PlanProgress,
  mocks: readonly MockDone[],
  today: string,
  canStay: boolean,
  started = mocks.length,
): { done: PlanDone; progress: PlanProgress } {
  const isInPlan = (date: string) => date >= plan.builtOn;
  const archived = [...progress.past.filter(({ date }) => !isInPlan(date)), ...plan.days.filter(({ date }) => date < today)];
  const places = mockPlaces(plan, takenMocks(mocks, started, today), Math.max(0, PLAN_CONFIG.mocks - started));
  // The old id goes along unread: every version of the plan numbers its own tasks.
  const withDone = (day: PlanDay) => tasksOf(day, progress.done, mocks, places).map(({ doneOn, ...task }): { task: Task; doneOn: string | null } => ({ task, doneOn }));
  /** Mocks that were taken on a day without one in the plan. */
  const unplanned = (list: readonly { task: Task }[], fits: (date: string) => boolean) => mocks.filter(({ n, date }) => fits(date) && !list.some(({ task }) => task.type === "mock" && task.n === n));
  const mockTask = ({ n, date }: MockDone) => ({ task: { type: "mock", n, minutes: PLAN_CONFIG.mockMinutes } as Task, doneOn: date });

  const old = archived.flatMap(withDone).filter(({ doneOn }) => doneOn !== null);
  const sum = (tasks: readonly { task: Task }[]) => tasks.reduce((minutes, { task }) => minutes + task.minutes, 0);
  // A finished day counts in full: its tasks can take less than the time the learner gave.
  const studied = archived.map((day) => {
    const tasks = withDone(day);
    const isFinished = tasks.length > 0 && tasks.every(({ task, doneOn }) => doneOn !== null || isSpare(task));
    return Math.max(isFinished ? day.minutes : 0, sum(tasks.filter(({ doneOn }) => doneOn !== null)));
  });
  const own = plan.days.filter(({ date }) => date === today).flatMap(withDone);
  const now = [...own, ...unplanned(own, (date) => date === today).map(mockTask)];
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
      minutes: studied.reduce((total, minutes) => total + minutes, sum(unplanned(old, (date) => date < today).map(mockTask))),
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
