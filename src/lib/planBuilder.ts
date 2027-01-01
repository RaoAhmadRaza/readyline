// Screen 8: builds a dated study plan from the check result and the learner's weekly minutes.
// Pure and import-free at runtime (type imports only), so the server, the browser and `node --test` share it.
import type { Weekday } from "@/components/plan/logic";
import type { ExamPageData } from "@/data/exams/types";
import type { PlanConfig } from "./planConfig";
import type { SectionResult } from "./pointsAtRisk";

export type PlanMode = "normal" | "focus";

export type PlanDone = {
  /** Addresses of the guide topics already read: they don't come back. */
  read: string[];
  /** Practice questions already used up, by section. */
  questions: Record<string, number>;
  /** Minutes studied before today. */
  minutes: number;
  /** Tasks that stay on today, or were ticked before their day. */
  today: Task[];
  /** Today is still planned like any other day, beside those tasks. Otherwise they are all of today, unless there are none. */
  isTodayOpen?: boolean;
};

export type BuildInput = {
  id: string;
  version?: number;
  exam: Pick<ExamPageData, "slug" | "sections">;
  /** Ranked by points at risk; empty when the check is unknown (sections then follow the exam's weights). */
  result: Pick<SectionResult, "section" | "atRisk">[];
  /** Wrong and "I don't know" answers from the check. */
  missed: { questionId: string; checkedAt: string }[];
  /** The learner's whole review list, when they have one: it counts instead of `missed`. */
  waiting?: readonly Waiting[];
  /** null = "No date yet". */
  examDate: string | null;
  /** 120 means "120 or more". */
  minutes: Record<Weekday, number>;
  timeZone: string;
  today: string;
  mode?: PlanMode;
  /** Mocks the learner has already started: the plan holds only the rest, numbered on from there. */
  mocksTaken?: number;
  /** What the learner did with an earlier version of this plan. */
  done?: PlanDone;
  config: PlanConfig;
  /** Practice questions written for this exam, shared between its sections by exam weight. */
  practiceQuestions: number;
  /** Guide topics per section name, in reading order, with the minutes each takes to read. */
  topics: Record<string, { id: string; title: string; minutes: number }[]>;
};

/** A question that still comes back: the day it was last seen, and which gap it waits for. */
export type Waiting = { last: string; step: number };

export type Task = {
  type: "read" | "drill" | "reviews" | "mock";
  section?: string;
  topic?: string;
  href?: string;
  questions?: number;
  dueCount?: number;
  /** Mock number, 1-based. */
  n?: number;
  minutes: number;
};

export type PlanDay = { date: string; minutes: number; rest: boolean; isToday: boolean; isExam: boolean; tasks: Task[] };

export type Plan = {
  id: string;
  version: number;
  exam: string;
  examDate: string;
  isTarget: boolean;
  mode: PlanMode;
  daysToGo: number;
  weeklyMinutes: number;
  topSection: string;
  mocks: { n: number; date: string }[];
  /** Today up to and including the exam (or target) day. */
  days: PlanDay[];
  /** Weeks 2..N as plain lines, without the "Week n" prefix. Empty when the exam is 7 days away or less. */
  weekSummaries: { week: number; label: string }[];
  timeShort?: { coveragePct: number; suggestedDate: string };
  mockShortfall?: { needed: number; scheduled: number; reason: string };
  builtOn: string;
};

const DAY_MS = 86400000;
const YEAR_DAYS = 365;
const WEEK = 7;
const ROUND_TO = 5;
const WEEKDAY_OF_UTC: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as Weekday[];

const toUtc = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};
const fromUtc = (time: number) => new Date(time).toISOString().slice(0, 10);
export const addDays = (iso: string, days: number) => fromUtc(toUtc(iso) + days * DAY_MS);
const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
export const weekdayOf = (iso: string) => WEEKDAY_OF_UTC[new Date(toUtc(iso)).getUTCDay()];

/** The calendar date of an instant in `timeZone`. */
const dateIn = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(instant));

/** "Sun 10 Jan". */
export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(toUtc(iso));

/** "6 h 45", "6 h", "45 min". */
export function hoursLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest}` : `${hours} h`;
}

/** "No day", "Only 1 day", "Only 2 days". */
export const daysWithMinutes = (n: number) => (n === 0 ? "No day" : `Only ${n} ${n === 1 ? "day" : "days"}`);

const roundTo5 = (value: number) => Math.max(ROUND_TO, Math.round(value / ROUND_TO) * ROUND_TO);
const floorTo5 = (value: number) => Math.floor(value / ROUND_TO) * ROUND_TO;

/** Study minutes from `from` up to (not including) `to`. */
const minutesBetween = (from: string, to: string, minutes: Record<Weekday, number>) => {
  let total = 0;
  for (let date = from; date < to; date = addDays(date, 1)) total += minutes[weekdayOf(date)];
  return total;
};

/** Evenly spread picks: always the first and last candidate, the rest in between. */
function spread<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items;
  if (count === 1) return [items[items.length - 1]];
  return Array.from({ length: count }, (_, i) => items[Math.round((i * (items.length - 1)) / (count - 1))]);
}

/** Sections in points-at-risk order, then any the check didn't ask, by exam weight. */
function rankedSections(input: BuildInput) {
  const risk = new Map(input.result.map(({ section, atRisk }) => [section, atRisk]));
  const asked = input.result.map(({ section }) => section).filter((name) => input.exam.sections.some((s) => s.name === name));
  const rest = input.exam.sections.map(({ name }) => name).filter((name) => !risk.has(name));
  // No check: every section weighs its share of the exam.
  const weightOf = (name: string) =>
    risk.size ? Math.max(risk.get(name) ?? 0, 1) : (input.exam.sections.find((s) => s.name === name)?.approx ?? 1);
  return [...asked, ...rest].map((name) => ({ name, weight: weightOf(name) }));
}

type ReviewDays = { from: string; end: string; gaps: readonly number[]; isStudyDay: (date: string) => boolean };

/**
 * How many reviews come back on each day before `end`, if every review is done on its day: each gap counts from the last
 * review. Dates move off rest days; past ones come back on the first study day.
 */
export function reviewsByDate(waiting: readonly Waiting[], { from, end, gaps, isStudyDay }: ReviewDays) {
  const due = new Map<string, number>();
  for (const { last, step } of waiting) {
    let seen = last;
    for (const gap of gaps.slice(step)) {
      let date = addDays(seen, gap);
      if (date < from) date = from;
      while (date < end && !isStudyDay(date)) date = addDays(date, 1);
      if (date >= end) break;
      due.set(date, (due.get(date) ?? 0) + 1);
      seen = date;
    }
  }
  return due;
}

/** Today stays exactly as it was. */
const keepsToday = ({ done }: BuildInput) => done !== undefined && done.today.length > 0 && !done.isTodayOpen;

function pickMocks(input: BuildInput, end: string) {
  const { mockMinutes, mockWindowDays, reviewOnlyDays } = input.config;
  const taken = input.mocksTaken ?? 0;
  const mocks = Math.max(0, input.config.mocks - taken);
  const lastDays = addDays(end, -reviewOnlyDays);
  const hasMockToday = input.done?.today.some(({ type }) => type === "mock") ?? false;
  const firstDay = keepsToday(input) || hasMockToday ? addDays(input.today, 1) : input.today;
  const longDays = (windowDays: number) => {
    const windowStart = addDays(end, -windowDays);
    const candidates: string[] = [];
    for (let date = windowStart > firstDay ? windowStart : firstDay; date < lastDays; date = addDays(date, 1)) {
      if (input.minutes[weekdayOf(date)] >= mockMinutes) candidates.push(date);
    }
    return candidates;
  };
  // An exam on a Monday loses its last weekend to reviews, so the window may open that much sooner.
  const usual = longDays(mockWindowDays);
  const dates = spread(usual.length < mocks ? longDays(mockWindowDays + reviewOnlyDays) : usual, mocks);
  return dates.map((date, i) => ({ n: taken + i + 1, date }));
}

const topicHref = (input: BuildInput, section: string, topic: string) =>
  `${input.exam.sections.find((s) => s.name === section)?.guideHref ?? ""}#${topic}`;

function withoutRead(input: BuildInput): BuildInput {
  if (!input.done?.read.length) return input;
  const read = new Set(input.done.read);
  const topics = Object.entries(input.topics).map(([section, list]) => [section, list.filter(({ id }) => !read.has(topicHref(input, section, id)))]);
  return { ...input, topics: Object.fromEntries(topics) };
}

/**
 * Weak sections first: each slot goes to the section furthest behind its risk-weighted share. A topic takes its own reading
 * time; practice in the same section fills the rest of the slot, or the next section's work when that one has none left.
 */
function makeAllocator(input: BuildInput) {
  const sections = rankedSections(input);
  const focus = input.mode === "focus" ? new Set(sections.slice(0, input.config.focusSections).map(({ name }) => name)) : null;
  const totalWeight = sections.reduce((sum, { weight }) => sum + weight, 0);
  const assigned = new Map(sections.map(({ name }) => [name, 0]));
  const reads = new Map(sections.map(({ name }) => [name, 0]));
  const drills = new Map(sections.map(({ name }) => [name, 0]));
  // New questions still unasked in each section. A section with none left, and nothing to read, is finished.
  const left = new Map(input.exam.sections.map(({ name, weight }) => [name, Math.max(0, floorTo5((input.practiceQuestions * weight) / 100) - (input.done?.questions[name] ?? 0))]));
  let total = 0;

  return function allocate(slotMinutes: number, usedToday: Set<string>): Task[] {
    // In focus mode the smaller sections still get their one Read, if the guide has one for them.
    const canRead = (name: string) => reads.get(name) === 0 && (input.topics[name] ?? []).length > 0;
    const hasNew = (name: string) => (left.get(name) ?? 0) > 0 || (reads.get(name) ?? 0) < (input.topics[name] ?? []).length;
    const open = sections.filter(({ name }) => !usedToday.has(name) && (focus && !focus.has(name) ? canRead(name) : hasNew(name)));
    if (!open.length) return [];
    const behind = ({ name, weight }: { name: string; weight: number }) =>
      (weight / totalWeight) * (total + slotMinutes) - (assigned.get(name) ?? 0);
    const pick = open.reduce((best, candidate) => (behind(candidate) > behind(best) ? candidate : best));
    const name = pick.name;
    const topics = input.topics[name] ?? [];
    const readCount = reads.get(name) ?? 0;
    const drillCount = drills.get(name) ?? 0;
    const isFocusOnly = focus !== null && !focus.has(name);
    const questionsLeft = isFocusOnly ? 0 : (left.get(name) ?? 0);
    const shouldRead = readCount < topics.length && (!questionsLeft || readCount <= drillCount / 2);
    const { drillMinutesPerQuestion, maxDrillQuestions, readMinutes, quickCheckMinutes } = input.config;
    usedToday.add(name);
    const spend = (minutes: number) => {
      assigned.set(name, (assigned.get(name) ?? 0) + minutes);
      total += minutes;
    };

    const tasks: Task[] = [];
    let free = slotMinutes;
    if (shouldRead) {
      const topic = topics[readCount];
      const minutes = Math.min(topic.minutes + quickCheckMinutes, readMinutes, slotMinutes);
      tasks.push({ type: "read", section: name, topic: topic.title, href: topicHref(input, name, topic.id), minutes });
      reads.set(name, readCount + 1);
      spend(minutes);
      free -= minutes;
      // Too short for the smallest set.
      if (free < ROUND_TO * drillMinutesPerQuestion) return tasks;
      if (!questionsLeft) return [...tasks, ...allocate(free, usedToday)];
    }
    const wanted = roundTo5(free / drillMinutesPerQuestion);
    const questions = Math.min(wanted, questionsLeft, maxDrillQuestions);
    const minutes = questions === wanted ? free : Math.ceil(questions * drillMinutesPerQuestion);
    spend(minutes);
    drills.set(name, drillCount + 1);
    left.set(name, questionsLeft - questions);
    return [...tasks, { type: "drill", section: name, questions, minutes }];
  };
}

/** One line for a week of the plan. */
export function weekLabel(days: PlanDay[], end: string, isTarget: boolean, mocks: Plan["mocks"], reviewOnly: string[]) {
  const inWeek = (date: string) => days.some((day) => day.date === date);
  if (inWeek(end)) {
    const only = reviewOnly.length ? `${reviewOnly.map(shortDate).join(" and ")} reviews only` : "";
    return ["Light review", only, `${isTarget ? "Target" : "Exam"} on ${shortDate(end)}`].filter(Boolean).join(" · ");
  }
  const bySection = new Map<string, number>();
  for (const task of days.flatMap(({ tasks }) => tasks)) {
    if (task.section) bySection.set(task.section, (bySection.get(task.section) ?? 0) + task.minutes);
  }
  const main = [...bySection].toSorted((a, b) => b[1] - a[1]).slice(0, 2).map(([name]) => name).join(" and ");
  const weekMocks = mocks.filter(({ date }) => inWeek(date)).map(({ n, date }) => `Mock ${n} on ${shortDate(date)}`);
  if (weekMocks.length) return [main, ...weekMocks].filter(Boolean).join(" · ");
  const reviewDays = days.filter(({ tasks }) => tasks.some(({ type }) => type === "reviews")).length;
  const minutes = days.reduce((sum, day) => sum + (day.isExam ? 0 : day.minutes), 0);
  const reviews = reviewDays ? `reviews on ${reviewDays} ${reviewDays === 1 ? "day" : "days"}` : "";
  return [main, hoursLabel(minutes), reviews].filter(Boolean).join(" · ");
}

function timeCheck(input: BuildInput, end: string): Plan["timeShort"] {
  const needed = input.config.minutesNeeded[input.exam.slug] ?? Math.max(...Object.values(input.config.minutesNeeded));
  const covered = (input.done?.minutes ?? 0) + minutesBetween(input.today, end, input.minutes);
  const coverage = covered / needed;
  if (coverage >= input.config.shortThreshold || input.mode === "focus") return undefined;
  const limit = addDays(input.today, YEAR_DAYS);
  let total = covered;
  let date = end;
  while (total < needed && date < limit) {
    total += input.minutes[weekdayOf(date)];
    date = addDays(date, 1);
  }
  return { coveragePct: Math.round(coverage * 100), suggestedDate: date };
}

export function buildPlan(asked: BuildInput): Plan {
  const input = withoutRead(asked);
  const { config, today } = input;
  const isTarget = input.examDate === null;
  const end = input.examDate ?? addDays(today, config.targetWeeksNoDate * WEEK);
  const lastDays = addDays(end, -config.reviewOnlyDays);
  const waiting = input.waiting ?? input.missed.map(({ checkedAt }) => ({ last: dateIn(checkedAt, input.timeZone), step: 0 }));
  const reviews = reviewsByDate(waiting, { from: today, end, gaps: config.reviewOffsets, isStudyDay: (date) => input.minutes[weekdayOf(date)] > 0 });
  const mocks = pickMocks(input, end);
  const allocate = makeAllocator(input);

  const days: PlanDay[] = [];
  for (let date = today; date <= end; date = addDays(date, 1)) {
    const minutes = date === end ? 0 : input.minutes[weekdayOf(date)];
    const day: PlanDay = { date, minutes, rest: date !== end && minutes === 0, isToday: date === today, isExam: date === end, tasks: [] };
    days.push(day);
    if (day.isToday) day.tasks.push(...(input.done?.today ?? []));
    if (day.rest || day.isExam || (day.isToday && keepsToday(input))) continue;

    const usedMinutes = day.tasks.reduce((sum, task) => sum + task.minutes, 0);
    const hasReviewed = day.tasks.some(({ type }) => type === "reviews");
    const dueCount = hasReviewed ? 0 : (reviews.get(date) ?? 0);
    const reviewMinutes = Math.ceil(dueCount * config.reviewMinutesPerQuestion);
    if (date >= lastDays) {
      if (!hasReviewed) day.tasks.push({ type: "reviews", dueCount, minutes: dueCount ? reviewMinutes : minutes });
      continue;
    }
    if (dueCount) day.tasks.push({ type: "reviews", dueCount, minutes: reviewMinutes });
    const mock = mocks.find((m) => m.date === date);
    if (mock) {
      day.tasks.push({ type: "mock", n: mock.n, minutes: config.mockMinutes });
      continue;
    }
    const free = minutes - usedMinutes - (dueCount ? reviewMinutes : 0);
    const slots = free <= 0 ? 0 : Math.min(minutes >= config.twoTaskMinutes ? 2 : 1, 2 - day.tasks.filter(({ type }) => type !== "read").length);
    const usedToday = new Set<string>();
    for (let slot = 0; slot < slots; slot++) day.tasks.push(...allocate(Math.floor(free / slots), usedToday));
    // Nothing new is left to read or practise: the day is for reviews.
    if (!day.tasks.length) day.tasks.push({ type: "reviews", dueCount, minutes });
  }

  const daysToGo = daysBetween(today, end);
  const weekSummaries: Plan["weekSummaries"] = [];
  if (daysToGo > WEEK) {
    const reviewOnly = days.filter(({ date, rest, isExam }) => date >= lastDays && !rest && !isExam).map(({ date }) => date);
    for (let week = 2; (week - 1) * WEEK < days.length; week++) {
      weekSummaries.push({ week, label: weekLabel(days.slice((week - 1) * WEEK, week * WEEK), end, isTarget, mocks, reviewOnly) });
    }
  }

  const ranked = rankedSections(input);
  const mocksLeft = Math.max(0, config.mocks - (input.mocksTaken ?? 0));
  const shortfall =
    mocks.length < mocksLeft
      ? {
          needed: mocksLeft,
          scheduled: mocks.length,
          reason: `${daysWithMinutes(mocks.length)} ${mocks.length > 1 ? "have" : "has"} ${config.mockMinutes} minutes in the two weeks before your reviews-only days`,
        }
      : undefined;
  const timeShort = timeCheck(input, end);

  return {
    id: input.id,
    version: input.version ?? 1,
    exam: input.exam.slug,
    examDate: end,
    isTarget,
    mode: input.mode ?? "normal",
    daysToGo,
    weeklyMinutes: Object.values(input.minutes).reduce((sum, value) => sum + value, 0),
    topSection: ranked[0]?.name ?? "",
    mocks,
    days,
    weekSummaries,
    ...(timeShort ? { timeShort } : {}),
    ...(shortfall ? { mockShortfall: shortfall } : {}),
    builtOn: today,
  };
}
