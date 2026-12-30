"use client";

import { useEffect, useRef, useState } from "react";
import { DateForm } from "./DateForm";
import { ANSWERS, MOVE_NOTE, newOutcome } from "./logic";
import { NotThisTime } from "./NotThisTime";
import { Passed } from "./Passed";
import { SaveLine } from "./SaveLine";
import { focusTitle } from "./TitleFocus";
import type { ExamAnswer, ExamDayView, Outcome } from "./types";
import { useSave } from "./useSave";

export type AfterView = Extract<ExamDayView, { face: "after" }>;
type AfterProps = {
  view: AfterView;
  /** Chosen on home. */
  asked: ExamAnswer | null;
};

type QuestionProps = { view: AfterView; chosen: ExamAnswer | null; onChoose: (answer: ExamAnswer) => void };

const Question = ({ view, chosen, onChoose }: QuestionProps) => (
  <>
    <p className="exam-day-eyebrow">{view.examName}</p>
    <h1 id="exam-day-title" tabIndex={-1} data-exam-day-title="" className="exam-day-title">
      How did it go?
    </h1>
    <p className="exam-day-sub">{view.date}</p>
    <div className="exam-day-answers" role="group" aria-labelledby="exam-day-title">
      {ANSWERS.map(({ key, label }) => (
        <button key={key} type="button" className="exam-day-answer" aria-pressed={chosen === key} onClick={() => onChoose(key)}>
          {label}
        </button>
      ))}
    </div>
  </>
);

/** After the exam: the question, then the learner's answer with what belongs to it. */
export function After({ view, asked }: AfterProps) {
  const { saveTo, outcome, today } = view;
  // A link from home never replaces an answer that is already saved.
  const { saved, draft, state, save, send, retry } = useSave(saveTo, outcome, outcome ?? (asked && newOutcome(asked)));
  const [isChanging, setChanging] = useState(false);
  /** The answer is on the server, so the page can move on to its part. */
  const isAnswered = saved !== null && saved.answer === draft?.answer && !isChanging;

  const isFirst = useRef(true);
  useEffect(() => {
    if (!isFirst.current) return;
    isFirst.current = false;
    if (!outcome && asked) void send();
  });

  // Once it is saved, the address asks for nothing any more.
  useEffect(() => {
    if (!saved) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("answer")) return;
    url.searchParams.delete("answer");
    if (saveTo.sample) url.searchParams.set("sample", saveTo.sample);
    window.history.replaceState(null, "", url);
  }, [saved, saveTo.sample]);

  const wasAnswered = useRef(isAnswered);
  useEffect(() => {
    if (wasAnswered.current === isAnswered) return;
    wasAnswered.current = isAnswered;
    focusTitle();
  }, [isAnswered]);

  function choose(answer: ExamAnswer) {
    setChanging(false);
    if (answer === saved?.answer) return save(saved, "answer");
    save(newOutcome(answer), "answer");
  }

  if (!isAnswered) {
    return (
      <section className="exam-day-card exam-day-roomy" aria-labelledby="exam-day-title">
        <Question view={view} chosen={draft?.answer ?? null} onChoose={choose} />
        <SaveLine state={state} part="answer" onRetry={retry} />
      </section>
    );
  }

  const current = draft ?? saved;
  const said = (
    <div className="exam-day-said">
      <p>
        Your answer: <b>{ANSWERS.find(({ key }) => key === saved.answer)!.label}</b>
      </p>
      <button type="button" className="exam-day-link" aria-label="Change your answer" onClick={() => setChanging(true)}>
        Change
      </button>
    </div>
  );
  const change = (part: "match" | "mayCount" | "sections", next: Partial<Outcome>) => save({ ...current, ...next }, part);
  const line = (part: "match" | "mayCount" | "sections") => <SaveLine state={state} part={part} onRetry={retry} />;

  switch (saved.answer) {
    case "passed":
      return <Passed said={said} outcome={current} change={change} line={line} />;
    case "not-this-time":
      return <NotThisTime said={said} view={view} saved={saved} change={change} line={line} />;
    case "not-yet":
      return (
        <section className="exam-day-card" aria-label="Your exam date">
          {said}
          <h1 tabIndex={-1} data-exam-day-title="" className="exam-day-sr">
            When is your exam?
          </h1>
          <DateForm saveTo={saveTo} today={today} start={{ examDate: null, noDate: false }} note={MOVE_NOTE} />
        </section>
      );
  }
}
