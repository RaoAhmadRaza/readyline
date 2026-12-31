import Link from "next/link";
import type { CSSProperties, RefObject } from "react";
import { CheckIcon, CrossIcon, InfoIcon } from "./icons";
import { comesBackLine, letterOf } from "./logic";
import { RichText } from "./RichText";
import type { CheckResult, QuestionOption } from "./types";

type Props = {
  result: CheckResult;
  options: QuestionOption[];
  nextLabel: string | null;
  nextSubline?: string;
  onNext: () => void;
  onAnswerAgain?: () => void;
  verdictRef: RefObject<HTMLParagraphElement | null>;
};

function VerdictIcon({ result }: { result: CheckResult }) {
  if (result.dontKnow) return <InfoIcon className="qc-verdict-icon" />;
  return (
    <span className="qc-mark qc-verdict-icon" data-ok={result.correct || undefined}>
      {result.correct ? <CheckIcon /> : <CrossIcon />}
    </span>
  );
}

/** Opens below the options and pushes the page down; it never covers an answer. */
export function ExplanationPanel({ result, options, nextLabel, nextSubline, onNext, onAnswerAgain, verdictRef }: Props) {
  return (
    <div className="qc-panel">
      <div className="qc-panel-clip">
        <div className="qc-panel-content">
          <p ref={verdictRef} tabIndex={-1} className="qc-verdict">
            <VerdictIcon result={result} />
            {result.verdict}
          </p>
          {result.comesBackInDays !== undefined && <p className="qc-comes-back">{comesBackLine(result.comesBackInDays)}</p>}
          {onAnswerAgain && (
            <button type="button" className="qc-again" onClick={onAnswerAgain}>
              Answer again
            </button>
          )}

          <ul className="qc-reasons">
            {options.map((option, i) => {
              const isRight = result.correctOptionIds.includes(option.id);
              const trap = result.trap?.optionId === option.id ? result.trap : null;
              return (
                <li key={option.id} className="qc-reason" style={{ "--i": i } as CSSProperties}>
                  <span className="qc-chip">{letterOf(i)}</span>
                  <span className="qc-mark" data-ok={isRight || undefined}>
                    {isRight ? <CheckIcon /> : <CrossIcon />}
                    <span className="sr-only">{isRight ? "Right." : "Wrong."}</span>
                  </span>
                  <p className="qc-reason-text">
                    <strong data-code={option.isCode || undefined}>{option.text}</strong>
                    {trap && (
                      <>
                        {" "}
                        <span className="qc-trap">Trap</span>
                      </>
                    )}
                    {" — "}
                    <RichText text={trap?.text ?? result.reasons[option.id] ?? ""} />
                  </p>
                </li>
              );
            })}
          </ul>

          {result.easyToMixUp && (
            <div className="qc-mixup">
              <p className="qc-mixup-label">Easy to mix up</p>
              <p>
                <RichText text={result.easyToMixUp} />
              </p>
            </div>
          )}

          <p className="qc-source">
            <a href={result.source.url} target="_blank" rel="noopener">
              Source: {result.source.title} ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <span className="qc-source-date"> · checked {result.source.checkedAt}</span>
          </p>

          <div className="qc-panel-foot">
            <Link href={result.guide.href} className="qc-guide">
              Read: {result.guide.title} →
            </Link>
            {nextLabel && (
              <div className="qc-next">
                <button type="button" className="qc-primary" onClick={onNext}>
                  {nextLabel}
                </button>
                {nextSubline && <p className="qc-next-subline">{nextSubline}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
