"use client";

import { useLayoutEffect, useState } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { ReportDialogStub } from "@/components/question/ReportDialogStub";
import type { CheckQuestion } from "@/data/checks/types";
import { AnswerIcon } from "./RiskList";
import { useFinishedCheck } from "./useFinishedCheck";

type Props = { slug: string; shortName: string; questions: CheckQuestion[] };

const noop = () => {};

/** All ten answers in check order, read-only, each with its full explanation. */
export function ReviewView({ slug, shortName, questions }: Props) {
  const check = useFinishedCheck(slug, questions);
  const [reportRef, setReportRef] = useState<string | null>(null);

  // The cards arrive after the browser's own jump to #q-n, so jump again once they exist.
  useLayoutEffect(() => {
    if (check && location.hash)
      document
        .getElementById(decodeURIComponent(location.hash.slice(1)))
        ?.scrollIntoView();
  }, [check]);
  const back = (
    <a href={`/exams/${slug}/check/result`} className="result-link">
      ← Back to result
    </a>
  );

  return (
    <div className="result-col review">
      <p className="result-eyebrow">Your 10 answers · {shortName}</p>
      {back}
      {check ? (
        <>
          <nav aria-label="Jump to a question" className="review-index">
            {check.items.map((item, i) => (
              <a
                key={item.question.id}
                href={`#q-${i + 1}`}
                className="review-chip"
              >
                <AnswerIcon item={item} />
                <span className="sr-only">Question</span> {i + 1}
              </a>
            ))}
          </nav>
          {check.items.map((item, i) => (
            <section
              key={item.question.id}
              id={`q-${i + 1}`}
              aria-label={`Question ${i + 1} of 10`}
              className="review-card"
            >
              <QuestionCard
                question={item.question}
                context="check"
                initial={{
                  phase: "done",
                  selected: item.selected,
                  dontKnow: item.dontKnow,
                  result: item.result,
                }}
                nextLabel=""
                onCheck={() => Promise.resolve(item.result)}
                onNext={noop}
                onReport={setReportRef}
              />
            </section>
          ))}
          {back}
          <ReportDialogStub
            questionRef={reportRef}
            onClose={() => setReportRef(null)}
          />
        </>
      ) : (
        <div aria-hidden="true" className="result-bone review-bone" />
      )}
    </div>
  );
}
