import type { KeyboardEvent } from "react";
import { Tip } from "@/components/question/Tip";
import { FieldError } from "./DateQuestion";
import {
  ALL_ZERO_MESSAGE,
  canCopyMonday,
  dayMessage,
  formatTotal,
  MAX_MINUTES,
  MINUTE_OPTIONS,
  parseMinutes,
  type Minutes,
  type MinutesByDay,
  type Weekday,
} from "./logic";

export type Pulse = { days: Weekday[]; n: number };

type RowProps = {
  day: Weekday;
  name: string;
  value: Minutes | null;
  isInvalid: boolean;
  hasRing: boolean;
  pulse: "a" | "b" | undefined;
  autoFocus: boolean;
  onChange: (day: Weekday, value: Minutes | null) => void;
  onLeave: () => void;
  onKeyDown?: (event: KeyboardEvent) => void;
};

const segmentName = (minutes: Minutes) => (minutes === MAX_MINUTES ? "120 minutes or more" : `${minutes} minutes`);
const segmentText = (minutes: Minutes) => (minutes === MAX_MINUTES ? "120+" : String(minutes));

/**
 * One day: native radios styled as segments (arrow keys within the day, Tab between days, and they post without
 * JavaScript), or a native select on phones. CSS shows one of the two; only the visible one carries a value.
 */
function DayRow({ day, name, value, isInvalid, hasRing, pulse, autoFocus, onChange, onLeave, onKeyDown }: RowProps) {
  const labelId = `plan-day-${day}`;
  const errorId = `plan-day-${day}-error`;
  const invalid = isInvalid ? { "aria-invalid": true, "aria-describedby": errorId } : {};

  return (
    <div className="plan-row" data-day={day}>
      <span id={labelId} className="plan-day">
        {name}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="plan-segs"
        data-ring={hasRing || undefined}
        data-pulse={pulse}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) onLeave();
        }}
        {...invalid}
      >
        {MINUTE_OPTIONS.map((minutes) => (
          <label key={minutes} className="plan-seg">
            <input
              type="radio"
              name={`min-${day}`}
              value={minutes}
              checked={value === minutes}
              autoFocus={autoFocus && minutes === 0}
              aria-label={segmentName(minutes)}
              onChange={() => onChange(day, minutes)}
            />
            <span aria-hidden="true">{segmentText(minutes)}</span>
          </label>
        ))}
      </div>
      <select
        name={`sel-${day}`}
        className="plan-select"
        aria-labelledby={labelId}
        value={value ?? ""}
        onChange={(event) => onChange(day, parseMinutes(event.target.value))}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        {...invalid}
      >
        <option value="">Choose…</option>
        {MINUTE_OPTIONS.map((minutes) => (
          <option key={minutes} value={minutes}>
            {segmentText(minutes)} min
          </option>
        ))}
      </select>
      {isInvalid && <FieldError id={errorId}>{dayMessage(name)}</FieldError>}
    </div>
  );
}

type Props = {
  order: Weekday[];
  names: Record<Weekday, string>;
  minutes: MinutesByDay;
  invalidDays: Weekday[];
  isAllZero: boolean;
  ringDay: Weekday | null;
  pulse: Pulse;
  autoFocusDay: Weekday | null;
  onDay: (day: Weekday, value: Minutes | null) => void;
  onSameWeekday: () => void;
  onWeekendsOff: () => void;
  onRingLeave: () => void;
  onLastKeyDown: (event: KeyboardEvent) => void;
};

export function TimeQuestion(props: Props) {
  const { order, names, minutes, invalidDays, isAllZero, ringDay, pulse, autoFocusDay } = props;
  const canCopy = canCopyMonday(minutes);
  const last = order[order.length - 1];

  return (
    <section className="plan-q" aria-labelledby="plan-time-label">
      <h2 id="plan-time-label" className="plan-label">
        How much time do you have each day?
      </h2>
      <p id="plan-time-hint" className="plan-hint">
        Be honest, it&apos;s better to plan less and do it.
      </p>
      <div className="plan-shortcuts">
        <Tip label="Choose Monday first" disabled={canCopy}>
          {/* aria-disabled, not disabled: a disabled button can't be hovered or focused, so its tooltip would never show. */}
          <button
            type="button"
            className="plan-pill"
            aria-disabled={!canCopy}
            onClick={canCopy ? props.onSameWeekday : undefined}
          >
            Same every weekday
          </button>
        </Tip>
        <button type="button" className="plan-pill" onClick={props.onWeekendsOff}>
          Weekends off
        </button>
      </div>
      <p className="plan-caption" aria-hidden="true">
        minutes
      </p>
      <div
        className="plan-days"
        role="group"
        aria-labelledby="plan-time-label"
        aria-describedby={isAllZero ? "plan-time-hint plan-all-zero-error" : "plan-time-hint"}
      >
        {order.map((day) => (
          <DayRow
            key={day}
            day={day}
            name={names[day]}
            value={minutes[day]}
            isInvalid={invalidDays.includes(day)}
            hasRing={ringDay === day}
            pulse={pulse.days.includes(day) ? (pulse.n % 2 ? "a" : "b") : undefined}
            autoFocus={autoFocusDay === day}
            onChange={props.onDay}
            onLeave={props.onRingLeave}
            onKeyDown={day === last ? props.onLastKeyDown : undefined}
          />
        ))}
      </div>
      {isAllZero && <FieldError id="plan-all-zero-error">{ALL_ZERO_MESSAGE}</FieldError>}
      <p className="plan-total">{formatTotal(minutes)}</p>
    </section>
  );
}
