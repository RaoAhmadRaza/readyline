import { useState, type ReactNode } from "react";
import { CharCount, FieldError } from "@/components/contact/parts";
import { countChars, crossing, normalizeRef } from "@/components/contact/rules";
import type { QuestionContext } from "@/components/question/types";
import { isTooLong, MAX_TEXT, MESSAGES, reasonsFor, type Field, type ReportTarget, type Values } from "./logic";

/** Where focus goes for a field; the first radio stands for the reasons. */
export const fieldId = (id: string, field: Field) => `${id}-${field}`;

type Props = {
  id: string;
  kind: ReportTarget["kind"];
  /** Where the question was shown. */
  context?: QuestionContext;
  values: Values;
  errors: Field[];
  isSignedIn: boolean;
  onChange: (change: Partial<Values>) => void;
};

const Optional = () => <span className="contact-optional">(optional)</span>;
const ids = (...parts: (string | false)[]) => parts.filter(Boolean).join(" ") || undefined;

export function ReportFields({ id, kind, context, values, errors, isSignedIn, onChange }: Props) {
  const has = (field: Field) => errors.includes(field);
  const error = (field: Field): ReactNode => has(field) && <FieldError id={`${id}-${field}-error`}>{MESSAGES[field]}</FieldError>;
  const errorId = (field: Field) => has(field) && `${id}-${field}-error`;

  return (
    <>
      {kind === "manual" && (
        <div className="contact-field">
          <label htmlFor={fieldId(id, "ref")}>Reference code</label>
          <input
            id={fieldId(id, "ref")}
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="#B2C-0142"
            value={values.ref}
            onChange={(event) => onChange({ ref: event.target.value })}
            onBlur={(event) => event.target.value.trim() && onChange({ ref: normalizeRef(event.target.value) })}
            aria-invalid={has("ref") || undefined}
            aria-describedby={ids(errorId("ref"), `${id}-ref-hint`)}
            className="contact-input contact-mono"
          />
          <p id={`${id}-ref-hint`} className="contact-hint">
            Shown on every question, next to Report.
          </p>
          {error("ref")}
        </div>
      )}

      <div>
        {/* role: a plain fieldset can't say it is required or invalid. */}
        <fieldset
          role="radiogroup"
          aria-labelledby={`${id}-legend`}
          aria-required="true"
          aria-invalid={has("reason") || undefined}
          aria-describedby={ids(errorId("reason"))}
          className="report-reasons"
        >
          <legend id={`${id}-legend`} className="report-legend">
            What&apos;s wrong?
          </legend>
          {reasonsFor(kind, context).map(({ value, label }, i) => (
            <label key={value} className="report-row">
              <input
                id={i === 0 ? fieldId(id, "reason") : undefined}
                type="radio"
                name={`${id}-reason`}
                value={value}
                checked={values.reason === value}
                onChange={() => onChange({ reason: value })}
                className="report-radio"
              />
              {label}
            </label>
          ))}
        </fieldset>
        {error("reason")}
      </div>

      <TextField id={id} values={values} error={error("text")} errorId={errorId("text")} onChange={onChange} />

      {isSignedIn ? (
        <p className="report-account">We&apos;ll reply to your account email.</p>
      ) : (
        <div className="contact-field">
          <label htmlFor={fieldId(id, "email")}>
            Email for our reply <Optional />
          </label>
          <input
            id={fieldId(id, "email")}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={(event) => onChange({ email: event.target.value })}
            aria-invalid={has("email") || undefined}
            aria-describedby={ids(errorId("email"), `${id}-email-hint`)}
            className="contact-input"
          />
          <p id={`${id}-email-hint`} className="contact-hint">
            Leave your email and we&apos;ll tell you what we found.
          </p>
          {error("email")}
        </div>
      )}
    </>
  );
}

type TextProps = Pick<Props, "id" | "values" | "onChange"> & { error: ReactNode; errorId: string | false };

function TextField({ id, values, error, errorId, onChange }: TextProps) {
  const [said, setSaid] = useState("");
  const isRequired = values.reason === "other";
  const isOver = isTooLong(values.text);
  const count = countChars(values.text);

  const change = (next: string) => {
    // Speaks only when the count crosses a line, never on every key.
    const crossed = crossing(count, countChars(next), MAX_TEXT, "report");
    if (crossed) setSaid(crossed);
    onChange({ text: next });
  };

  return (
    <div className="contact-field">
      <label htmlFor={fieldId(id, "text")}>Tell us more {!isRequired && <Optional />}</label>
      <textarea
        id={fieldId(id, "text")}
        required={isRequired}
        placeholder="What do you think the right answer is, and why? A link helps."
        value={values.text}
        onChange={(event) => change(event.target.value)}
        aria-invalid={Boolean(errorId) || isOver || undefined}
        aria-describedby={ids(errorId, isOver && `${id}-long`, `${id}-count`)}
        className="contact-input report-text"
      />
      <div className="contact-under">
        {error || <span />}
        <CharCount id={`${id}-count`} count={count} max={MAX_TEXT} />
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
