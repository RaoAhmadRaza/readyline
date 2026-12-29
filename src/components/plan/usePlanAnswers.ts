import { useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { useAnnouncer, useBrowserEnv, useToday } from "./hooks";
import {
  dayNames,
  daysBetween,
  daysLabel,
  emptyMinutes,
  formatTotal,
  localeFirstDay,
  sameEveryWeekday,
  validateDate,
  weekendsOff,
  weekOrder,
  type DateErrorCode,
  type Minutes,
  type PlanErrors,
  type PlanInputs,
  type Weekday,
} from "./logic";
import { restoreFrom, useDeviceState, writeDraft } from "./storage";
import type { Pulse } from "./TimeQuestion";

type Shown = { date: DateErrorCode | null; days: Weekday[]; allZero: boolean };

const NO_ERRORS: Shown = { date: null, days: [], allZero: false };
/** Matches the CSS breakpoint where each day's segments become a select. */
const PHONE_QUERY = "(max-width: 699px)";
const ANNOUNCE_DELAY_MS = 300;
/** Before hydration (and without JavaScript) the server can't know the locale: Monday first, English names. */
const SERVER_LOCALE = "en-GB";

const toShown = (errors: PlanErrors | null): Shown =>
  errors ? { date: errors.date, days: errors.emptyDays, allZero: errors.allZero } : NO_ERRORS;

/** The first invalid control in reading order: the date, then the first empty day (or the first day if all are 0). */
function firstInvalid(shown: Shown, order: Weekday[]): "date" | Weekday | null {
  if (shown.date) return "date";
  return order.find((day) => shown.days.includes(day)) ?? (shown.allZero ? order[0] : null);
}

/** What a form post without JavaScript sent back. */
type Posted = { values: PlanInputs | null; errors: PlanErrors | null };

/**
 * The date and time answers behind plan setup (screen 7) and the first set-up (screen 17): this device's draft, errors,
 * shortcuts and announcements. `exam` is "" while none is chosen: that draft goes along to the exam they choose.
 */
export function usePlanAnswers(exam: string, posted: Posted) {
  const device = useDeviceState(exam);
  const env = useBrowserEnv();
  const restored = useMemo(() => restoreFrom(device.draftRaw, device.planRaw), [device.draftRaw, device.planRaw]);
  const [edited, setEdited] = useState<PlanInputs | null>(null);
  const inputs: PlanInputs = edited ??
    posted.values ??
    restored.inputs ?? { examDate: null, noDate: false, minutes: emptyMinutes(), timeZone: env?.timeZone ?? "UTC" };
  const today = useToday(inputs.timeZone);
  const locale = env?.locale ?? SERVER_LOCALE;
  const order = useMemo(() => weekOrder(localeFirstDay(locale)), [locale]);
  const names = useMemo(() => dayNames(locale), [locale]);

  const [shown, setShown] = useState<Shown>(() => toShown(posted.errors));
  const [ringDay, setRingDay] = useState<Weekday | null>(null);
  const [pulse, setPulse] = useState<Pulse>({ days: [], n: 0 });
  const { message, announce } = useAnnouncer();
  const formRef = useRef<HTMLFormElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  // A server render after a no-JS post focuses its first error with autofocus.
  const autoFocusTarget = posted.errors ? firstInvalid(toShown(posted.errors), order) : null;

  const update = (next: PlanInputs) => {
    setEdited(next);
    writeDraft(exam, next);
  };

  /** The answers so far go with the learner to another exam. */
  const moveTo = (nextExam: string) => {
    const current = edited ?? posted.values ?? restored.inputs;
    if (current) writeDraft(nextExam, current);
  };

  const onDate = (examDate: string | null) => {
    update({ ...inputs, examDate });
    const isValid = !!today && validateDate(examDate, false, today) === null;
    // Clears an error as soon as the date is valid; never shows a new one while typing.
    if (isValid) setShown((current) => (current.date ? { ...current, date: null } : current));
    if (today && examDate && isValid) {
      announce(daysLabel(daysBetween(today, examDate)), ANNOUNCE_DELAY_MS);
    }
  };

  const onDateBlur = (event: FocusEvent<HTMLInputElement>) => {
    if ((event.relatedTarget as HTMLInputElement | null)?.name === "noDate") return;
    if (today) setShown((current) => ({ ...current, date: validateDate(inputs.examDate, inputs.noDate, today) }));
  };

  const onNoDate = (noDate: boolean) => {
    update({ ...inputs, noDate, examDate: noDate ? null : inputs.examDate });
    if (noDate) setShown((current) => ({ ...current, date: null }));
  };

  /** Errors clear as soon as their day is answered, and the all-zero one once any day is above 0. */
  const applyMinutes = (minutes: PlanInputs["minutes"], changed: Weekday[]) => {
    update({ ...inputs, minutes });
    setShown((current) => ({
      ...current,
      days: current.days.filter((day) => !changed.includes(day)),
      allZero: current.allZero && Object.values(minutes).every((value) => value === 0),
    }));
  };

  const onDay = (day: Weekday, value: Minutes | null) => {
    const minutes = { ...inputs.minutes, [day]: value };
    applyMinutes(minutes, value === null ? [] : [day]);
    setPulse((current) => ({ ...current, days: [] }));
    announce(formatTotal(minutes), ANNOUNCE_DELAY_MS);
  };

  const applyShortcut = (minutes: PlanInputs["minutes"], changed: Weekday[], text: string) => {
    applyMinutes(minutes, changed);
    setPulse((current) => ({ days: changed, n: current.n + 1 }));
    announce(text);
  };

  const focusFirstInvalid = (target: "date" | Weekday | null) => {
    if (target === "date") {
      dateRef.current?.focus({ preventScroll: true });
      dateRef.current?.scrollIntoView({ block: "nearest" });
      return;
    }
    const row = formRef.current?.querySelector<HTMLElement>(`[data-day="${target}"]`);
    if (!row) return;
    const isPhone = window.matchMedia(PHONE_QUERY).matches;
    const control = isPhone ? row.querySelector("select") : (row.querySelector<HTMLElement>("input:checked") ?? row.querySelector<HTMLElement>("input"));
    control?.focus({ preventScroll: true });
    row.scrollIntoView({ block: "nearest" });
    if (!isPhone) setRingDay(target);
  };

  /** Shows them all and moves the focus to the first, unless an earlier question takes it. */
  const showErrors = (errors: PlanErrors, moveFocus = true) => {
    const next = toShown(errors);
    setShown(next);
    if (moveFocus) focusFirstInvalid(firstInvalid(next, order));
  };

  /** Enter on the last field (the last day, or the time zone select) submits. */
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    formRef.current?.requestSubmit();
  };

  return {
    device,
    env,
    restored,
    inputs,
    today,
    message,
    formRef,
    showErrors,
    moveTo,
    dateProps: {
      examDate: inputs.examDate,
      noDate: inputs.noDate,
      today,
      error: shown.date,
      inputRef: dateRef,
      autoFocus: autoFocusTarget === "date",
      onDate,
      onBlur: onDateBlur,
      onNoDate,
    },
    timeProps: {
      order,
      names,
      minutes: inputs.minutes,
      invalidDays: shown.days,
      isAllZero: shown.allZero,
      ringDay,
      pulse,
      autoFocusDay: autoFocusTarget === "date" ? null : autoFocusTarget,
      onDay,
      onSameWeekday: () => applyShortcut(sameEveryWeekday(inputs.minutes), ["tue", "wed", "thu", "fri"], "Copied Monday to Tuesday–Friday."),
      onWeekendsOff: () => applyShortcut(weekendsOff(inputs.minutes), ["sat", "sun"], "Saturday and Sunday set to 0."),
      onRingLeave: () => setRingDay(null),
      onLastKeyDown: submitOnEnter,
    },
    zoneProps: {
      timeZone: inputs.timeZone,
      onChange: (timeZone: string) => update({ ...inputs, timeZone }),
      onKeyDown: submitOnEnter,
    },
  };
}
