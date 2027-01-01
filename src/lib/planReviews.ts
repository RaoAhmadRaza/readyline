// The reviews on a plan's days, as the learner's own list has them, and what still fits beside them. Pure, like planProgress.ts.
import type { Task, Waiting } from "./planBuilder";
import type { PlanConfig } from "./planConfig";
import type { TrackedDay, TrackedTask } from "./planProgress";

/** The learner's review list, and how many of it were due when today began. */
export type ReviewList = { waiting: readonly Waiting[]; dueThisMorning: number };

/** Practice comes in fives, as in the builder. */
const SET_STEP = 5;

/** Reviews that the plan didn't know of when it was built. */
export const reviewsId = (date: string) => `${date}/reviews`;
/** Reviews that only fill a day with no other work: nothing is due, so the time is free. */
export const isSpare = ({ type, dueCount }: Task) => type === "reviews" && !dueCount;
export const isOpen = ({ doneOn }: TrackedTask) => doneOn === null;
export const minutesOf = (tasks: readonly Task[]) => tasks.reduce((sum, task) => sum + (isSpare(task) ? 0 : task.minutes), 0);

/** The tasks that fit into `room` minutes: open practice gets shorter first, then reading has to move to another day. */
function fitted(tasks: readonly TrackedTask[], room: number, { drillMinutesPerQuestion }: PlanConfig) {
  let over = minutesOf(tasks) - room;
  const shorter = tasks
    .toReversed()
    .flatMap((task): TrackedTask[] => {
      if (over <= 0 || task.type !== "drill" || !isOpen(task)) return [task];
      const questions = Math.max(0, Math.floor((task.minutes - over) / drillMinutesPerQuestion / SET_STEP) * SET_STEP);
      const minutes = Math.ceil(questions * drillMinutesPerQuestion);
      over -= task.minutes - minutes;
      return questions > 0 ? [{ ...task, questions, minutes }] : [];
    })
    .toReversed();
  const moves = new Set<TrackedTask>();
  for (const task of shorter.filter((one) => one.type === "read" && isOpen(one)).toReversed()) {
    if (over <= 0) break;
    moves.add(task);
    over -= task.minutes;
  }
  return { tasks: shorter.filter((task) => !moves.has(task)), pushedOut: [...moves] };
}

type DayReviews = { due: number; /** Today only: what was due when it began. */ dueThisMorning: number; isLight: boolean; config: PlanConfig };

/** One day with `due` reviews: first on the list, with new work cut to the time that is left. */
export function withReviews(day: TrackedDay, { due, dueThisMorning, isLight, config }: DayReviews) {
  const old = day.tasks.find(({ type }) => type === "reviews");
  const others = day.tasks.filter(({ type }) => type !== "reviews");
  const dueCount = due || dueThisMorning;
  if (!dueCount && !isLight && others.length > 0) return { tasks: others, pushedOut: [] };
  const minutesFor = (count: number) => Math.ceil(count * config.reviewMinutesPerQuestion);
  const reviews: TrackedTask = {
    type: "reviews",
    dueCount,
    minutes: dueCount ? minutesFor(dueCount) : day.minutes,
    id: old?.id ?? reviewsId(day.date),
    doneOn: due ? null : dueThisMorning ? day.date : (old?.doneOn ?? null),
  };
  if (others.some(({ type }) => type === "mock")) return { tasks: [reviews, ...others], pushedOut: [] };
  // What was reviewed this morning still took its time, so today's practice keeps one size all day.
  const { tasks, pushedOut } = fitted(others, day.minutes - minutesFor(Math.max(due, dueThisMorning)), config);
  return { tasks: [reviews, ...tasks], pushedOut };
}
