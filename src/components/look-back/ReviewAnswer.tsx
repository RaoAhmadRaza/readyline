import Link from "next/link";
import { QuestionCard } from "@/components/question/QuestionCard";
import type { ReviewQuestion } from "./types";

const noop = () => {};

/** One question, read-only. The card shows the options, the verdict and the reasons; what it has no place for sits around it. */
export const ReviewAnswer = ({ title, review }: { title: string; review: ReviewQuestion }) => {
  const { question, selected, isBlank, result, corrected, practise } = review;
  return (
    <>
      {corrected && (
        <p className="look-back-corrected">
          Corrected on {corrected.on}.{corrected.isRescored && " Your score was updated."} <Link href="/corrections">See corrections</Link>
        </p>
      )}
      <QuestionCard
        question={question}
        context="check"
        title={title}
        readOnly
        pageArrowKeys
        motion="none"
        nextLabel=""
        // "I don't know" marks no option as the learner's, which is right for a blank one too.
        initial={{ phase: "done", selected, dontKnow: isBlank, result }}
        onCheck={() => Promise.resolve(result)}
        onNext={noop}
      />
      {practise && (
        <Link href={practise.href} className="look-back-button look-back-line look-back-practise">
          {practise.label}
        </Link>
      )}
    </>
  );
};

type WaitingProps = { title: string; waitsFor: "answer" | "connection" | "retry"; onRetry: () => void };

export const Waiting = ({ title, waitsFor, onRetry }: WaitingProps) => (
  <div className="look-back-waiting" aria-busy={waitsFor === "answer"}>
    <h2 className="look-back-heading">{title}</h2>
    {waitsFor === "answer" && (
      <div className="look-back-shapes" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    )}
    {waitsFor === "connection" && (
      <div role="status">
        <p className="look-back-says">Connect to open this question.</p>
        <p className="look-back-hint">Questions you already opened still show.</p>
      </div>
    )}
    {waitsFor === "retry" && (
      <div role="alert">
        <p className="look-back-says">We couldn&apos;t open this question.</p>
        <button type="button" className="look-back-button look-back-line" onClick={onRetry}>
          Try again
        </button>
      </div>
    )}
  </div>
);
