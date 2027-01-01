// A mock counts on the day it was taken, whatever day the plan had for it. Pure, like planProgress.ts.
import type { Plan, PlanDay, Task } from "./planBuilder";
import type { MockDone, PlanProgress, TrackedDay, TrackedTask } from "./planProgress";

/** `isRunning`: started and not finished, so it belongs to today. */
export type TakenMock = { n: number; date: string; isRunning?: true };
/** By the id of a planned mock: the mock that was taken then or later, "free" when the day isn't needed any more, or "open". */
export type MockPlaces = ReadonlyMap<string, TakenMock | "free" | "open">;

export const taskId = (date: string, index: number) => `${date}/${index}`;
/** "open" until trackPlan() numbers the mocks that are left. */
const NO_NUMBER = 0;
export const isToNumber = ({ type, n }: Task) => type === "mock" && n === NO_NUMBER;

export const takenMocks = (mocks: readonly MockDone[], started: number, today: string): TakenMock[] =>
  started > mocks.length ? [...mocks, { n: started, date: today, isRunning: true }] : [...mocks];

/** The mocks that are `left` keep the last of the plan's mock days, so one taken early doesn't move the next one. */
export function mockPlaces({ days }: Pick<Plan, "days">, taken: readonly TakenMock[], left: number): MockPlaces {
  const planned = days.flatMap(({ date, tasks }) => tasks.flatMap(({ type }, i) => (type === "mock" ? [{ id: taskId(date, i), date }] : [])));
  const onItsDay = new Map(planned.flatMap(({ id, date }) => taken.filter((mock) => mock.date === date).slice(0, 1).map((mock) => [id, mock] as const)));
  const others = planned.filter(({ id }) => !onItsDay.has(id));
  const used = new Set([...onItsDay.values()].map(({ n }) => n));
  const rest = others.map(({ id, date }, i): [string, TakenMock | "free" | "open"] => {
    if (i >= others.length - left) return [id, "open"];
    const later = taken.find((mock) => mock.date > date && !mock.isRunning && !used.has(mock.n));
    if (later) used.add(later.n);
    return [id, later ?? "free"];
  });
  return new Map([...onItsDay, ...rest]);
}

/** A day's tasks with their ids and ticks, its mock as `places` says. Days of an earlier version of the plan have no places. */
export function tasksOf({ date, tasks }: PlanDay, done: PlanProgress["done"], mocks: readonly MockDone[], places: MockPlaces): TrackedTask[] {
  return tasks.flatMap((task, i): TrackedTask[] => {
    const id = taskId(date, i);
    if (task.type !== "mock") return [{ ...task, id, doneOn: done[id] ?? null }];
    const place = places.get(id) ?? mocks.find((mock) => mock.date === date) ?? mocks.find(({ n }) => n === task.n) ?? "open";
    if (place === "free") return [];
    if (place === "open") return [{ ...task, id, n: NO_NUMBER, doneOn: null }];
    return [{ ...task, id, n: place.n, doneOn: "isRunning" in place ? null : place.date }];
  });
}

/** The mocks still to start, with their days: the one answer every page shows. */
export const mocksAhead = (days: readonly TrackedDay[], started: number) =>
  days.flatMap(({ date, tasks }) => tasks.flatMap(({ type, n = NO_NUMBER }) => (type === "mock" && n > started ? [{ n, date }] : [])));
