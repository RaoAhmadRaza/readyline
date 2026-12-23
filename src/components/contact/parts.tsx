import type { ReactNode, Ref } from "react";
import { AlertIcon, CheckIcon } from "./icons";

/** The line under a field: icon plus navy text, so the error never rests on colour alone. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="contact-error">
      <AlertIcon className="contact-error-icon" />
      {children}
    </p>
  );
}

/** A white row with a red left edge. Announced as soon as it appears. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="contact-notice">
      <AlertIcon className="contact-error-icon" />
      <p>{children}</p>
    </div>
  );
}

export function CharCount({ id, count, max }: { id: string; count: number; max: number }) {
  const isOver = count > max;
  return (
    <p id={id} className="contact-count" data-over={isOver || undefined}>
      {isOver && <AlertIcon className="contact-error-icon" />}
      {count} / {max}
    </p>
  );
}

/** The sent state. Its heading takes focus so the change is heard. */
export function Sent({ masked, reply, headingRef, onAnother }: { masked: string; reply: string; headingRef: Ref<HTMLHeadingElement>; onAnother: () => void }) {
  return (
    <div className="contact-sent">
      <span className="contact-sent-mark">
        <CheckIcon />
      </span>
      <h2 ref={headingRef} tabIndex={-1} className="contact-sent-title">
        Sent.
      </h2>
      <p className="contact-sent-text">
        We&apos;ll reply to <span className="contact-mono">{masked}</span> {reply}.
      </p>
      <button type="button" className="contact-another" onClick={onAnother}>
        Send another
      </button>
    </div>
  );
}
