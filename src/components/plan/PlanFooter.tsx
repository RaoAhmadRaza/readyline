import { useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { Spinner } from "@/components/question/icons";
import { AlertIcon } from "./DateQuestion";
import { useKeyboardOpen } from "./hooks";

type SubmitProps = {
  label: string;
  isPending: boolean;
  hasFailed: boolean;
  /** Shown instead of the label and its arrow while sending. */
  pendingLabel?: string;
  hasArrow?: boolean;
  /** Under the button, in the same bar on phones. */
  children?: ReactNode;
};

/** The mint button. On phones it sits in a bar fixed to the bottom, hidden while the on-screen keyboard is open. */
export function SubmitBar({ label, isPending, hasFailed, pendingLabel, hasArrow = true, children }: SubmitProps) {
  const isKeyboardOpen = useKeyboardOpen();
  return (
    <div className="plan-submit-bar" data-keyboard={isKeyboardOpen || undefined}>
      {hasFailed && (
        <p className="plan-error plan-server-error" role="alert">
          <AlertIcon />
          <span>We couldn&apos;t build your plan. Try again.</span>
        </p>
      )}
      <button type="submit" className="plan-submit" aria-busy={isPending || undefined} disabled={isPending}>
        {isPending && <Spinner />}
        {isPending && pendingLabel ? (
          <span>{pendingLabel}</span>
        ) : (
          <span>
            {label} {hasArrow && <span aria-hidden="true">→</span>}
          </span>
        )}
      </button>
      {children}
    </div>
  );
}

type ZoneProps = { timeZone: string; onChange: (timeZone: string) => void; onKeyDown: (event: KeyboardEvent) => void };

/** "Times in Asia/Karachi · change". Change swaps the line for a native select of every time zone. */
export function TimeZoneLine({ timeZone, onChange, onKeyDown }: ZoneProps) {
  const [isEditing, setEditing] = useState(false);
  const zones = useMemo(() => {
    const list = Intl.supportedValuesOf("timeZone");
    return list.includes(timeZone) ? list : [timeZone, ...list];
  }, [timeZone]);

  if (!isEditing) {
    return (
      <p className="plan-tz">
        <input type="hidden" name="timeZone" value={timeZone} />
        Times in {timeZone} ·{" "}
        <button type="button" className="plan-tz-change" onClick={() => setEditing(true)} aria-label={`Change time zone, now ${timeZone}`}>
          change
        </button>
      </p>
    );
  }
  return (
    <label className="plan-tz">
      Times in{" "}
      <select
        name="timeZone"
        className="plan-tz-select"
        value={timeZone}
        autoFocus
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      >
        {zones.map((zone) => (
          <option key={zone} value={zone}>
            {zone}
          </option>
        ))}
      </select>
    </label>
  );
}
