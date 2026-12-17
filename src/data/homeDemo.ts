/** Sample data for the home screen. It is the same learner as in sections 4 and 5, so the numbers have to agree. */

export type Task = { id: "reviews" | "setup" | "read"; label: string; done: boolean; adds: number };
export type Rule = { n: number; met: boolean; text: string };
export type DayState = "studied" | "rest" | "future";

export const homeDemo = {
  tasks: [
    { id: "reviews", label: "6 reviews", done: true, adds: 0 },
    { id: "setup", label: "20 Setup questions", done: false, adds: 20 },
    { id: "read", label: "Read: Cartridge paths", done: false, adds: 0 },
  ] as Task[],
  attempted: 312,
  total: 400,
  rules: [
    { n: 1, met: true, text: "Two mocks in a row at 45+" },
    { n: 2, met: true, text: "Both made of unseen questions" },
    { n: 3, met: false, text: "No section under 60%" },
    { n: 4, met: true, text: "Latest mock under 14 days old" },
  ] as Rule[],
  weak: { section: "Setup", pct: 57, correct: 8, of: 14, needs: 9 },
  week: { today: "Sat", studied: ["Wed", "Thu", "Fri", "Sat"], future: ["Sun"] },
};

const STUDY_MINUTES = 45;
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Every day of the week with what to draw, show on hover and say to a screen reader. */
export const weekDays = DAY_NAMES.map((name) => {
  const short = name.slice(0, 3);
  const { future, studied, today } = homeDemo.week;
  const isToday = short === today;
  if (future.includes(short)) return { name, short, isToday, state: "future" as DayState, tip: "Tomorrow", status: "upcoming" };
  if (studied.includes(short))
    return { name, short, isToday, state: "studied" as DayState, tip: `${short} · ${STUDY_MINUTES} min`, status: `studied ${STUDY_MINUTES} minutes` };
  return { name, short, isToday, state: "rest" as DayState, tip: "Rest day. Your plan moved, nothing lost.", status: "rest day" };
});

export const toggleTask = (tasks: Task[], id: Task["id"]) => tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));

/** Reviews add nothing: their questions were counted the first time. */
export const attemptedWith = (tasks: Task[]) => homeDemo.attempted + tasks.reduce((sum, task) => sum + (task.done ? task.adds : 0), 0);

export const doneCount = (tasks: Task[]) => tasks.filter((task) => task.done).length;

export const announce = (tasks: Task[], id: Task["id"]) => {
  const task = tasks.find((one) => one.id === id)!;
  return `${task.done ? "Task done" : "Task not done"}: ${task.label}. ${attemptedWith(tasks)} questions attempted.`;
};
