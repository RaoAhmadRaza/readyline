"use client";

import "@/components/question/question.css";
import "./plan.css";
import { useRouter } from "next/navigation";
import { useActionState, useMemo, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from "react";
import { noteFailure } from "@/components/offline/connection";
import { planAction, type PlanActionState } from "./actions";
import { DateQuestion } from "./DateQuestion";
import { useAnnouncer, useBrowserEnv, useToday } from "./hooks";
import {
  dayNames,
  daysBetween,
  daysLabel,
  emptyMinutes,
  formatTotal,
  hasErrors,
  localeFirstDay,
  sameEveryWeekday,
  validate,
  validateDate,
  weekendsOff,
  weekOrder,
  type DateErrorCode,
  type Minutes,
  type PlanErrors,
  type PlanInputs,
  type Weekday,
} from "./logic";
import { PlanGuard } from "./PlanGuard";
import { SubmitBar, TimeZoneLine } from "./PlanFooter";
import { readCheck, restoreFrom, useDeviceState, writeDraft, writePlan } from "./storage";
import { TimeQuestion, type Pulse } from "./TimeQuestion";

type Shown = { date: DateErrorCode | null; days: Weekday[]; allZero: boolean };

const NO_ERRORS: Shown = { date: null, days: [], allZero: false };
const INITIAL_ACTION: PlanActionState = { values: null, errors: null };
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

export function PlanSetup({ exam }: { exam: { slug: string } }) {
  const router = useRouter();
  const [actionState, formAction] = useActionState(planAction, INITIAL_ACTION);
  const device = useDeviceState(exam.slug);
  const env = useBrowserEnv();
  const restored = useMemo(() => restoreFrom(device.draftRaw, device.planRaw), [device.draftRaw, device.planRaw]);
  const [edited, setEdited] = useState<PlanInputs | null>(null);
  const inputs: PlanInputs = edited ??
    actionState.values ??
    restored.inputs ?? { examDate: null, noDate: false, minutes: emptyMinutes(), timeZone: env?.timeZone ?? "UTC" };
  const today = useToday(inputs.timeZone);
  const locale = env?.locale ?? SERVER_LOCALE;
  const order = useMemo(() => weekOrder(localeFirstDay(locale)), [locale]);
  const names = useMemo(() => dayNames(locale), [locale]);

  const [shown, setShown] = useState<Shown>(() => toShown(actionState.errors));
  const [ringDay, setRingDay] = useState<Weekday | null>(null);
  const [pulse, setPulse] = useState<Pulse>({ days: [], n: 0 });
  const [isPending, setPending] = useState(false);
  const [hasFailed, setFailed] = useState(false);
  const { message, announce } = useAnnouncer();
  const formRef = useRef<HTMLFormElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  // A server render after a no-JS post focuses its first error with autofocus.
  const autoFocusTarget = actionState.errors ? firstInvalid(toShown(actionState.errors), order) : null;

  const update = (next: PlanInputs) => {
    setEdited(next);
    writeDraft(exam.slug, next);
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

  const showErrors = (errors: PlanErrors) => {
    const next = toShown(errors);
    setShown(next);
    focusFirstInvalid(firstInvalid(next, order));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending || !today) return;
    const errors = validate(inputs, today);
    if (hasErrors(errors)) return showErrors(errors);
    setPending(true);
    setFailed(false);
    try {
      const checkSessionId = device.check?.kind === "finished" ? device.check.sessionId : restored.planSessionId;
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exam: exam.slug,
          checkSessionId,
          // The finished check this device holds; the mock server ranks the plan from it.
          check: readCheck(exam.slug),
          examDate: inputs.noDate ? null : inputs.examDate,
          minutesByWeekday: inputs.minutes,
          timeZone: inputs.timeZone,
          today,
        }),
      });
      const data: unknown = await response.json();
      if (response.status === 422 && typeof data === "object" && data !== null && "errors" in data) {
        setPending(false);
        return showErrors((data as { errors: PlanErrors }).errors);
      }
      const { planId, planUrl } = (data ?? {}) as { planId?: unknown; planUrl?: unknown };
      // Only a page of this exam: a reply must never send the learner elsewhere.
      if (!response.ok || typeof planId !== "string" || typeof planUrl !== "string" || !planUrl.startsWith(`/exams/${exam.slug}/`)) {
        throw new Error(`Plan build failed with status ${response.status}`);
      }
      writePlan(exam.slug, {
        ...inputs,
        planId,
        planUrl,
        checkSessionId,
        savedToAccount: false,
        saved: false,
        createdAt: new Date().toISOString(),
      });
      router.push(planUrl);
    } catch (error) {
      console.error("[plan setup]", error);
      noteFailure(error);
      setFailed(true);
      setPending(false);
    }
  };

  /** Enter on the last field (the last day, or the time zone select) submits. */
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    formRef.current?.requestSubmit();
  };

  const check = device.check;
  if (check && check.kind !== "finished" && !restored.hasPlan) {
    return <PlanGuard exam={exam.slug} next={check.kind === "in_progress" ? check.next : null} />;
  }

  return (
    <>
      <form ref={formRef} className="plan-card" action={formAction} onSubmit={submit} noValidate>
        <input type="hidden" name="exam" value={exam.slug} />
        <DateQuestion
          examDate={inputs.examDate}
          noDate={inputs.noDate}
          today={today}
          error={shown.date}
          inputRef={dateRef}
          autoFocus={autoFocusTarget === "date"}
          onDate={onDate}
          onBlur={onDateBlur}
          onNoDate={onNoDate}
        />
        <hr className="plan-rule" />
        <TimeQuestion
          order={order}
          names={names}
          minutes={inputs.minutes}
          invalidDays={shown.days}
          isAllZero={shown.allZero}
          ringDay={ringDay}
          pulse={pulse}
          autoFocusDay={autoFocusTarget === "date" ? null : autoFocusTarget}
          onDay={onDay}
          onSameWeekday={() =>
            applyShortcut(sameEveryWeekday(inputs.minutes), ["tue", "wed", "thu", "fri"], "Copied Monday to Tuesday–Friday.")
          }
          onWeekendsOff={() => applyShortcut(weekendsOff(inputs.minutes), ["sat", "sun"], "Saturday and Sunday set to 0.")}
          onRingLeave={() => setRingDay(null)}
          onLastKeyDown={submitOnEnter}
        />
        <div className="plan-bottom">
          <SubmitBar label={restored.hasPlan ? "Update my plan" : "Build my plan"} isPending={isPending} hasFailed={hasFailed} />
          <p className="plan-no-account">No account needed to see it.</p>
          {env && (
            <TimeZoneLine timeZone={inputs.timeZone} onChange={(timeZone) => update({ ...inputs, timeZone })} onKeyDown={submitOnEnter} />
          )}
        </div>
      </form>
      <p className="plan-sr" aria-live="polite">
        {message}
      </p>
    </>
  );
}
