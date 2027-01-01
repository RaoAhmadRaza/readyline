"use client";

import { useLayoutEffect, useRef } from "react";
import { InfoIcon } from "@/components/question/icons";
import { isExamOpen } from "@/data/exams/open";
import {
  dontKnowLine,
  EXAM_MARKS,
  estimateNote,
  pointsAtRisk,
  resultSentence,
  totalAtRisk,
  totalLine,
  type SectionInput,
} from "@/lib/pointsAtRisk";
import { playIntro } from "./intro";
import { RiskList } from "./RiskList";
import { ScoreTile, writeLcdScore } from "./ScoreTile";
import { StickyCta } from "./StickyCta";
import { useFinishedCheck } from "./useFinishedCheck";

type Summary = { id: string; ref: string; section: string; summary: string };

export type ResultViewProps = {
  slug: string;
  shortName: string;
  sections: (SectionInput & { guideHref: string })[];
  passScore: number;
  guideHref: string;
  questions: Summary[];
};

const QUESTIONS = 10;

/** Same sizes as the result, so nothing jumps when it arrives. */
const Skeleton = () => (
  <div aria-hidden="true" className="result-skeleton">
    <div className="result-summary">
      <span className="result-bone result-bone-sentence" />
      <span className="result-bone result-bone-tile" />
    </div>
    <span className="result-bone result-bone-note" />
    <span className="result-bone result-bone-list" />
  </div>
);

/** Screen 6. Client-rendered from this device's finished check (or the server's copy) inside the static shell. */
export function ResultView({
  slug,
  shortName,
  sections,
  passScore,
  guideHref,
  questions,
}: ResultViewProps) {
  const isOpen = isExamOpen(slug);
  const root = useRef<HTMLDivElement>(null);
  const check = useFinishedCheck(slug, questions);
  const items = check?.items ?? [];
  const right = items.filter(({ correct }) => correct).length;

  useLayoutEffect(() => {
    const element = root.current;
    if (!check || !element) return;
    element.closest("main")?.focus({ preventScroll: true });
    return playIntro(element, check.sessionId, right, (n) =>
      writeLcdScore(element, n),
    );
  }, [check, right]);

  const eyebrow = (
    <p className="result-eyebrow">Your 10-question check · {shortName}</p>
  );
  if (!check) {
    return (
      <div className="result-col">
        {eyebrow}
        <Skeleton />
      </div>
    );
  }

  const answers = items.map(({ question, correct, dontKnow }) => ({
    section: question.section,
    correct,
    dontKnow,
  }));
  const ranked = pointsAtRisk(sections, answers);
  const results = ranked.map((result) => ({
    ...result,
    guideHref: sections.find(({ section }) => section === result.section)!
      .guideHref,
  }));
  const total = totalAtRisk(ranked);
  const line = totalLine(total, passScore);
  const dontKnow = dontKnowLine(items.filter((item) => item.dontKnow).length);

  return (
    <div ref={root} className="result-col">
      <div className="result-summary">
        {eyebrow}
        <h1 data-intro="sentence" className="result-sentence">
          {resultSentence(ranked, right, QUESTIONS)}
        </h1>
        <div className="result-score">
          <ScoreTile score={right} />
          {dontKnow && <p className="result-aside">{dontKnow}</p>}
          {check.previousScore !== undefined && (
            <p className="result-aside">
              Last time: {check.previousScore} of 10
            </p>
          )}
        </div>
      </div>

      <p className="result-note">
        <InfoIcon className="result-note-icon" />
        {estimateNote(right, QUESTIONS)}
      </p>

      <h2 className="result-label">Sections, ranked by marks at risk</h2>
      <RiskList
        slug={slug}
        results={results}
        items={items}
        isCalm={right === 0}
      />

      <p className="result-total">
        {line.isAbove ? (
          line.text
        ) : (
          <>
            In total, about{" "}
            <strong>
              {total} of {EXAM_MARKS}
            </strong>{" "}
            exam marks look at risk. {line.text}
          </>
        )}
      </p>

      <div data-intro="next" className="result-next">
        {isOpen ? (
          <>
            <a href={`/exams/${slug}/plan`} className="result-cta" data-result-cta>
              Build my study plan{" "}
              <span aria-hidden="true" className="result-arrow">
                →
              </span>
            </a>
            <p className="result-cta-sub">
              Your exam date and free evenings → a day-by-day plan, weak sections
              first.
            </p>
          </>
        ) : (
          <p className="result-soon">
            The study plan and practice for this exam are coming soon.
          </p>
        )}
        <div className="result-secondary">
          <a href={`/exams/${slug}/check/review`} className="result-pill">
            Review my 10 answers
          </a>
          <a href={`/exams/${slug}/check?retake=1`} className="result-pill">
            Retake with new questions
          </a>
          <a href={guideHref} className="result-link">
            Read the study guide
          </a>
        </div>
        <a href="/method#points-at-risk" className="result-link result-how">
          How points at risk work →
        </a>
      </div>
      {isOpen && <StickyCta href={`/exams/${slug}/plan`} />}
    </div>
  );
}
