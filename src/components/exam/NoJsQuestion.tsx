import { letterOf } from "@/components/question/logic";
import { RichText } from "@/components/question/RichText";
import type { QuestionPublic } from "@/components/question/types";

/**
 * Question 1 as a plain form, rendered inside <noscript>. It posts to ./question-1, which redirects to the
 * prebuilt answer page for that choice. Same server check as the API.
 */
export const NoJsQuestion = ({ slug, question }: { slug: string; question: QuestionPublic }) => (
  <form method="post" action={`/exams/${slug}/question-1`} className="exam-nojs">
    <fieldset>
      <legend className="exam-nojs-text">
        <RichText text={question.text} />
      </legend>
      {question.options.map((option, i) => (
        <label key={option.id} className="exam-nojs-option">
          <input type="radio" name="choice" value={option.id} required />
          <span className="exam-nojs-letter">{letterOf(i)}</span>
          <span className={option.isCode ? "font-mono" : undefined}>{option.text}</span>
        </label>
      ))}
    </fieldset>
    <div className="exam-nojs-actions">
      <button type="submit" name="dontKnow" value="1" formNoValidate className="exam-text-button">
        I don’t know
      </button>
      <button type="submit" className="exam-btn">
        Check answer
      </button>
    </div>
  </form>
);
