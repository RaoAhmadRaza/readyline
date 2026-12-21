import type { FocusEvent, ReactNode, Ref } from "react";
import { InfoIcon } from "@/components/question/icons";
import { DATE_MESSAGES, dateLimits, daysBetween, daysLabel, isClose, validateDate, type DateErrorCode } from "./logic";

/** Tangerine triangle with a white mark: the alert icon for every error on this screen. */
export const AlertIcon = () => (
  <svg viewBox="0 0 24 22" aria-hidden="true" className="plan-alert-icon">
    <path fill="var(--qc-tangerine)" d="M10.3 1.5a2 2 0 0 1 3.4 0l9.6 16.6A2 2 0 0 1 21.6 21H2.4a2 2 0 0 1-1.7-2.9z" />
    <path stroke="#fff" strokeWidth="2.4" strokeLinecap="round" d="M12 7.5v5.5M12 16.8v.1" />
  </svg>
);

export const FieldError = ({ id, children }: { id: string; children: ReactNode }) => (
  <p id={id} className="plan-error">
    <AlertIcon />
    <span>{children}</span>
  </p>
);

/** Height and opacity in 150 ms (grid rows 0fr → 1fr); hidden from screen readers while closed. */
export const Reveal = ({ open, children }: { open: boolean; children: ReactNode }) => (
  <div className="plan-reveal" data-open={open || undefined} aria-hidden={!open}>
    <div>{children}</div>
  </div>
);

type Props = {
  examDate: string | null;
  noDate: boolean;
  today: string | null;
  error: DateErrorCode | null;
  inputRef: Ref<HTMLInputElement>;
  autoFocus: boolean;
  onDate: (value: string | null) => void;
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
  onNoDate: (checked: boolean) => void;
};

export function DateQuestion({ examDate, noDate, today, error, inputRef, autoFocus, onDate, onBlur, onNoDate }: Props) {
  const limits = today ? dateLimits(today) : null;
  const isValid = !!today && !noDate && validateDate(examDate, noDate, today) === null;
  const isNear = !!today && isClose(examDate, noDate, today);
  const describedBy = ["plan-date-hint", error ? "plan-date-error" : "", isNear ? "plan-close-note" : ""].filter(Boolean).join(" ");

  return (
    <section className="plan-q">
      <label htmlFor="plan-date" className="plan-label">
        When is your exam?
      </label>
      <p id="plan-date-hint" className="plan-hint">
        Booked or just a target. You can change it any time.
      </p>
      <div className="plan-date-shell" data-invalid={error ? "" : undefined} data-disabled={noDate || undefined}>
        <input
          ref={inputRef}
          id="plan-date"
          className="plan-date"
          type="date"
          name="examDate"
          value={examDate ?? ""}
          min={limits?.min}
          max={limits?.max}
          disabled={noDate}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => onDate(event.target.value || null)}
          onBlur={onBlur}
        />
      </div>
      {error && <FieldError id="plan-date-error">{DATE_MESSAGES[error]}</FieldError>}
      {isValid && today && examDate && <p className="plan-days-left">{daysLabel(daysBetween(today, examDate))}</p>}
      <Reveal open={isNear}>
        <p id="plan-close-note" className="plan-close-note">
          <InfoIcon className="plan-info-icon" />
          <span>That&apos;s close. We&apos;ll build the best short plan we can.</span>
        </p>
      </Reveal>
      <label className="plan-check">
        <input type="checkbox" name="noDate" checked={noDate} onChange={(event) => onNoDate(event.target.checked)} />
        <span className="plan-check-box" aria-hidden="true">
          <svg viewBox="0 0 16 16">
            <path pathLength="1" d="M3.5 8.5 6.5 11.5 12.5 4.5" />
          </svg>
        </span>
        No date yet
      </label>
      <Reveal open={noDate}>
        <p className="plan-target-note">We&apos;ll plan for a target date and tell you which one.</p>
      </Reveal>
    </section>
  );
}
