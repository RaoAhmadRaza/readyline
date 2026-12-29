import type { Ref } from "react";
import { FieldError } from "@/components/plan/DateQuestion";

export type ExamCard = { slug: string; name: string; facts: string };

type Props = {
  exams: ExamCard[];
  value: string;
  hasError: boolean;
  autoFocus: boolean;
  firstRef: Ref<HTMLInputElement>;
  onChoose: (slug: string) => void;
};

/** Native radios; the whole card is the label. */
export const ExamChoice = ({ exams, value, hasError, autoFocus, firstRef, onChoose }: Props) => (
  <fieldset
    role="radiogroup"
    aria-labelledby="start-exam-label"
    aria-describedby={hasError ? "start-exam-error" : undefined}
    aria-invalid={hasError || undefined}
    className="start-exams"
  >
    <legend id="start-exam-label" className="plan-label">Which exam?</legend>
    <div className="start-cards">
      {exams.map(({ slug, name, facts }, index) => (
        <label key={slug} className="start-card" data-invalid={hasError || undefined}>
          <input
            ref={index === 0 ? firstRef : undefined}
            type="radio"
            name="exam"
            value={slug}
            checked={slug === value}
            autoFocus={autoFocus && index === 0}
            onChange={() => onChoose(slug)}
          />
          <span className="start-card-text">
            <span className="start-card-name">{name}</span>
            <span className="start-card-facts">{facts}</span>
          </span>
          <span className="start-dot" aria-hidden="true" />
        </label>
      ))}
    </div>
    {hasError && <FieldError id="start-exam-error">Choose your exam.</FieldError>}
  </fieldset>
);
