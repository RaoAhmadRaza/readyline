"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import { Tooltip } from "@base-ui/react/tooltip";
import { CheckIcon, CrossIcon } from "@/components/question/icons";
import { atRiskSum, type SectionResult } from "@/lib/pointsAtRisk";
import type { CheckItem } from "./session";

type Summary = { id: string; ref: string; section: string; summary: string };
type Section = SectionResult & { guideHref: string };
type Props = {
  slug: string;
  results: Section[];
  items: CheckItem<Summary>[];
  isCalm: boolean;
};

const Chevron = () => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="result-chevron"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const AnswerIcon = ({
  item,
}: {
  item: Pick<CheckItem<unknown>, "correct" | "dontKnow">;
}) =>
  item.dontKnow ? (
    <span aria-hidden="true" className="result-icon" data-kind="dont-know">
      ?
    </span>
  ) : (
    <span
      aria-hidden="true"
      className="result-icon"
      data-kind={item.correct ? "right" : "wrong"}
    >
      {item.correct ? <CheckIcon /> : <CrossIcon />}
    </span>
  );

const answerWord = (item: CheckItem<Summary>) =>
  item.dontKnow ? "I don’t know" : item.correct ? "Right" : "Wrong";

/** Screen 6, block 2: one collapsible row per section, ranked; the first opens by default. */
export function RiskList({ slug, results, items, isCalm }: Props) {
  const maxQuestions = Math.max(
    ...results.map(({ examQuestions }) => examQuestions),
  );

  return (
    <ol className="result-list" data-calm={isCalm || undefined}>
      {results.map((result, i) => {
        const rank = i + 1;
        const sumId = `result-sum-${rank}`;
        return (
          <li key={result.section} className="result-row" data-intro="row">
            <Collapsible.Root defaultOpen={rank === 1}>
              <Collapsible.Trigger
                className="result-row-head"
                aria-describedby={sumId}
              >
                <span className="result-rank">{rank}</span>
                <span className="result-name">
                  {result.section}
                  {rank === 1 && result.atRiskShown > 0 && (
                    <span className="result-start">Start here</span>
                  )}
                </span>
                <span className="result-facts">
                  <span className="result-fact result-weight">
                    {result.weightPct}% of exam
                  </span>
                  <span className="result-fact">
                    {result.right} of {result.asked} right
                    {result.asked === 1 && (
                      <span className="result-one">Based on 1 question.</span>
                    )}
                  </span>
                  <Tooltip.Root>
                    <Tooltip.Trigger
                      delay={200}
                      render={
                        <span
                          className="result-fact result-risk"
                          data-zero={result.atRiskShown === 0 || undefined}
                        />
                      }
                    >
                      <span aria-hidden="true" className="result-dot" />
                      {result.atRiskShown === 0 ? (
                        "0 at risk"
                      ) : (
                        <>
                          {/* Read as "about", not "almost equal to". */}
                          <span aria-hidden="true">≈</span>
                          <span className="sr-only">about</span>{" "}
                          {result.atRiskShown} marks at risk
                        </>
                      )}
                    </Tooltip.Trigger>
                    <Tooltip.Portal>
                      <Tooltip.Positioner sideOffset={8}>
                        <Tooltip.Popup className="qc-tooltip result-tooltip">
                          {atRiskSum(result)}
                        </Tooltip.Popup>
                      </Tooltip.Positioner>
                    </Tooltip.Portal>
                  </Tooltip.Root>
                </span>
                <Chevron />
                <span aria-hidden="true" className="result-bar">
                  <span
                    data-intro="track"
                    className="result-track"
                    style={{
                      width: `${(result.examQuestions / maxQuestions) * 100}%`,
                    }}
                  >
                    <span
                      data-intro="fill"
                      className="result-fill"
                      style={{
                        width: `${(result.atRisk / result.examQuestions) * 100}%`,
                      }}
                    />
                  </span>
                </span>
              </Collapsible.Trigger>
              <span id={sumId} hidden>
                {atRiskSum(result)}
              </span>
              <Collapsible.Panel className="result-panel">
                <div className="result-panel-inner">
                  <ul className="result-questions">
                    {items.map((item, n) =>
                      item.question.section === result.section ? (
                        <li key={item.question.id}>
                          <a
                            href={`/exams/${slug}/check/review#q-${n + 1}`}
                            className="result-question"
                          >
                            <AnswerIcon item={item} />
                            <span className="sr-only">{answerWord(item)}:</span>
                            <span className="result-ref">
                              {item.question.ref}
                            </span>
                            <span className="result-qsummary">
                              {item.question.summary}
                            </span>
                            {item.dontKnow && (
                              <span aria-hidden="true" className="result-tag">
                                I don’t know
                              </span>
                            )}
                          </a>
                        </li>
                      ) : null,
                    )}
                  </ul>
                  <a href={result.guideHref} className="result-guide-link">
                    Read the guide: {result.section} →
                  </a>
                </div>
              </Collapsible.Panel>
            </Collapsible.Root>
          </li>
        );
      })}
    </ol>
  );
}
