// Plan setup (screen 7): the rules, pure and import-free so the browser, the server and `node --test` share them.

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const MINUTE_OPTIONS = [0, 15, 30, 45, 60, 90, 120] as const;
export type Minutes = (typeof MINUTE_OPTIONS)[number];
/** 120 means "120 or more". */
export const MAX_MINUTES = 120;

export type MinutesByDay = Record<Weekday, Minutes | null>;

/** What the learner answers; also the draft saved on this device. */
export type PlanInputs = { examDate: string | null; noDate: boolean; minutes: MinutesByDay; timeZone: string };

export type DateErrorCode = "empty" | "past" | "far";
export type PlanErrors = { date: DateErrorCode | null; emptyDays: Weekday[]; allZero: boolean };

export const DATE_MESSAGES: Record<DateErrorCode, string> = {
  empty: "Pick a date, or tick 'No date yet'.",
  past: "Pick a date from tomorrow on.",
  far: "Pick a date within the next 12 months. Access lasts 12 months.",
};
export const ALL_ZERO_MESSAGE = "Choose at least one day to study.";
export const dayMessage = (dayName: string) => `Choose a time for ${dayName} (0 is fine).`;

/** Not an error: dates this close get a note. */
export const CLOSE_DAYS = 7;
const DAY_MS = 86400000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const emptyMinutes = (): MinutesByDay =>
  Object.fromEntries(WEEKDAYS.map((day) => [day, null])) as MinutesByDay;

export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== "string" || timeZone.length === 0 || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Today's date ("YYYY-MM-DD") in `timeZone`. */
export const todayIn = (timeZone: string, now = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

const toUtc = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};
const fromUtc = (time: number) => new Date(time).toISOString().slice(0, 10);

/** A real calendar date, not just the right shape ("2027-02-30" fails). */
export const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" && ISO_DATE.test(value) && fromUtc(toUtc(value)) === value;

export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS);

/** The native field's min and max: tomorrow, and the same date next year (29 Feb rolls to 1 Mar). */
export function dateLimits(today: string) {
  const [year, month, day] = today.split("-").map(Number);
  return { min: fromUtc(toUtc(today) + DAY_MS), max: fromUtc(Date.UTC(year + 1, month - 1, day)) };
}

export function validateDate(examDate: string | null, noDate: boolean, today: string): DateErrorCode | null {
  if (noDate) return null;
  if (!isIsoDate(examDate)) return "empty";
  const { min, max } = dateLimits(today);
  if (examDate < min) return "past";
  if (examDate > max) return "far";
  return null;
}

/** Whether to show the close-date note: a valid date within 7 days. */
export const isClose = (examDate: string | null, noDate: boolean, today: string) =>
  !noDate && validateDate(examDate, noDate, today) === null && daysBetween(today, examDate as string) <= CLOSE_DAYS;

export const daysLabel = (days: number) => (days === 1 ? "Tomorrow · 1 day from today" : `${days} days from today`);

export function validate(inputs: PlanInputs, today: string): PlanErrors {
  const values = WEEKDAYS.map((day) => inputs.minutes[day]);
  return {
    date: validateDate(inputs.examDate, inputs.noDate, today),
    emptyDays: WEEKDAYS.filter((day) => inputs.minutes[day] === null),
    allZero: values.every((value) => value === 0),
  };
}

export const hasErrors = (errors: PlanErrors) => errors.date !== null || errors.emptyDays.length > 0 || errors.allZero;

/** "≈ 4 h 30 min a week"; "or more" once any day is 120+; empty days count as 0. */
export function formatTotal(minutes: MinutesByDay) {
  const values = WEEKDAYS.map((day) => minutes[day] ?? 0);
  const total = values.reduce<number>((sum, value) => sum + value, 0);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  const parts = [hours ? `${hours} h` : "", rest || !hours ? `${rest} min` : ""].filter(Boolean).join(" ");
  const orMore = values.some((value) => value >= MAX_MINUTES) ? " or more" : "";
  return `≈ ${parts}${orMore} a week`;
}

/** The week in locale order. `firstDay` follows Intl.Locale week info: 1 = Monday … 7 = Sunday. */
export function weekOrder(firstDay: number): Weekday[] {
  const start = Number.isInteger(firstDay) && firstDay >= 1 && firstDay <= 7 ? firstDay - 1 : 0;
  return [...WEEKDAYS.slice(start), ...WEEKDAYS.slice(0, start)];
}

type WeekInfoLocale = Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };

export function localeFirstDay(locale: string) {
  try {
    const value = new Intl.Locale(locale) as WeekInfoLocale;
    return (value.getWeekInfo?.() ?? value.weekInfo)?.firstDay ?? 1;
  } catch {
    return 1;
  }
}

/** Day names in `locale`: 1 Jan 2024 was a Monday. */
export function dayNames(locale: string): Record<Weekday, string> {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  } catch {
    format = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" });
  }
  return Object.fromEntries(WEEKDAYS.map((day, i) => [day, format.format(Date.UTC(2024, 0, 1 + i))])) as Record<Weekday, string>;
}

export const canCopyMonday = (minutes: MinutesByDay) => minutes.mon !== null;

export const sameEveryWeekday = (minutes: MinutesByDay): MinutesByDay =>
  canCopyMonday(minutes) ? { ...minutes, tue: minutes.mon, wed: minutes.mon, thu: minutes.mon, fri: minutes.mon } : minutes;

export const weekendsOff = (minutes: MinutesByDay): MinutesByDay => ({ ...minutes, sat: 0, sun: 0 });

export const parseMinutes = (value: unknown): Minutes | null => {
  const number = typeof value === "string" ? (/^\d{1,3}$/.test(value) ? Number(value) : null) : value;
  return MINUTE_OPTIONS.find((option) => option === number) ?? null;
};

/** A saved draft or plan, checked field by field. Anything malformed counts as nothing saved. */
export function parseInputs(raw: unknown): PlanInputs | null {
  if (typeof raw !== "object" || raw === null) return null;
  const data = raw as Record<string, unknown>;
  const stored = (typeof data.minutes === "object" && data.minutes !== null ? data.minutes : {}) as Record<string, unknown>;
  if (!isValidTimeZone(data.timeZone)) return null;
  return {
    examDate: isIsoDate(data.examDate) ? data.examDate : null,
    noDate: data.noDate === true,
    minutes: Object.fromEntries(WEEKDAYS.map((day) => [day, parseMinutes(stored[day])])) as MinutesByDay,
    timeZone: data.timeZone,
  };
}

/**
 * The form as posted without JavaScript. Desktop posts the radios (`min-mon`), phones the selects (`sel-mon`);
 * only the visible one has a value. A missing time zone falls back to UTC.
 */
export function inputsFromForm(get: (name: string) => string | null): PlanInputs {
  const timeZone = get("timeZone");
  const noDate = get("noDate") === "on";
  const examDate = get("examDate");
  return {
    examDate: !noDate && isIsoDate(examDate) ? examDate : null,
    noDate,
    minutes: Object.fromEntries(
      WEEKDAYS.map((day) => [day, parseMinutes(get(`min-${day}`)) ?? parseMinutes(get(`sel-${day}`))]),
    ) as MinutesByDay,
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
  };
}
