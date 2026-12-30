// Screen 8: every label the plan preview prints or reads out. Pure, so node tests check the exact wording.
import type { PlanDay, Task } from "@/lib/planBuilder";

const toUtc = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};
const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(toUtc(iso));

/** Card labels: the full section names don't fit a day card. */
const SHORT_SECTION: Record<string, string> = {
  "Application development": "App dev",
  "Data management using Business Manager": "Data mgmt",
  "Work with a B2C site": "B2C site",
  "Consulting and implementation strategies": "Consulting",
  "Practical application": "Practical",
  "Sales lifecycle": "Lifecycle",
  "Data management": "Data mgmt",
  "Predictive and generative AI": "AI",
};
export const shortSection = (name = "") => SHORT_SECTION[name] ?? name;

/** "24 JAN" for the LCD tile. */
export const lcdDate = (iso: string) => fmt(iso, { day: "numeric", month: "short" }).toUpperCase();
/** "6 H 45", "6 H", "45 M". */
export function lcdHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} M`;
  return rest ? `${hours} H ${rest}` : `${hours} H`;
}
/** "6 h 45 min", for the saved plan's card. */
export const shortHours = (minutes: number) =>
  [minutes >= 60 && `${Math.floor(minutes / 60)} h`, (minutes % 60 || !minutes) && `${minutes % 60} min`].filter(Boolean).join(" ");
/** "6 hours 45 minutes", for screen readers. */
export function spokenHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "", rest ? `${rest} minutes` : ""].filter(Boolean).join(" ") || "0 minutes";
}

export const longDate = (iso: string) => fmt(iso, { day: "numeric", month: "long" });
/** "14 Dec". */
export const dayMonth = (iso: string) => fmt(iso, { day: "numeric", month: "short" });
/** "7 Feb" in buttons, "Sat 16 Jan" elsewhere. */
export const shortDay = (iso: string) => fmt(iso, { weekday: "short", day: "numeric", month: "short" });
/** Card head: "Mon 21". */
export const cardDate = (iso: string) => fmt(iso, { weekday: "short", day: "numeric" });

/** "21–27 Dec", "28 Dec – 3 Jan" across a month, or "24 Jan" for one day. */
export function rangeLabel(days: PlanDay[]) {
  const first = days[0]?.date;
  const last = days.at(-1)?.date;
  if (!first || !last) return "";
  if (first === last) return dayMonth(first);
  if (first.slice(0, 7) === last.slice(0, 7)) return `${fmt(first, { day: "numeric" })}–${dayMonth(last)}`;
  return `${dayMonth(first)} – ${dayMonth(last)}`;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What a card prints: type, then section and count. */
export function taskParts(task: Task): { type: string; detail: string[] } {
  switch (task.type) {
    case "read":
      return { type: "Read:", detail: [task.topic ?? ""] };
    case "drill":
      return { type: "Drill", detail: [shortSection(task.section), `${task.questions} q`] };
    case "reviews":
      return { type: "Reviews", detail: [task.dueCount ? `${task.dueCount} due` : "light day"] };
    case "mock":
      return { type: `Mock ${task.n ?? ""}`.trim(), detail: ["105 min, timed"] };
  }
}

/** One task inside a day's spoken name: "drill, Application development, 15 questions". */
export function spokenTask(task: Task) {
  switch (task.type) {
    case "read":
      return `read ${task.topic}`;
    case "drill":
      return `drill, ${task.section}, ${plural(task.questions ?? 0, "question", "questions")}`;
    case "reviews":
      return task.dueCount ? `reviews, ${task.dueCount} due` : "reviews only";
    case "mock":
      return `full mock ${task.n}, 105 minutes`;
  }
}

/** The accessible name of a gated task button. */
export const gatedTaskLabel = (task: Task) => {
  const spoken = spokenTask(task);
  return `${spoken[0].toUpperCase()}${spoken.slice(1)}. Needs a free account.`;
};

/** "Monday 21 December, today, 45 minutes: read Controllers and routes." */
export function dayLabel(day: PlanDay, examName: string) {
  const date = fmt(day.date, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  if (day.isExam) return `${date}: exam day, ${examName}.`;
  if (day.rest) return `${date}${day.isToday ? ", today" : ""}: rest day.`;
  const head = [date, day.isToday ? "today" : "", `${day.minutes} minutes`].filter(Boolean).join(", ");
  return `${head}: ${day.tasks.map(spokenTask).join("; ")}.`;
}
