"use client";

import { useId, useState } from "react";
import { ChevronUpIcon } from "@/components/mock-exam/icons";
import { BookmarkIcon, CheckIcon, CrossIcon, FlagMarkIcon } from "@/components/question/icons";
import { QuestionCard } from "@/components/question/QuestionCard";
import { RichText } from "@/components/question/RichText";
import { filterRows, SHOW_NAMES, SHOWS, STATE_WORDS, type Show } from "./logic";
import type { DoneRow } from "./types";

const noop = () => {};

function Row({ row }: { row: DoneRow }) {
  const { n, state, isFlagged, isSaved, topic, question, checked } = row;
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  return (
    <li>
      <button type="button" className="practice-done-row" aria-expanded={isOpen} aria-controls={isOpen ? id : undefined} onClick={() => setIsOpen(!isOpen)}>
        <span className="practice-done-number">
          <span className="sr-only">Question </span>
          {String(n).padStart(2, "0")}
          <span className="sr-only">. </span>
        </span>
        <span className="practice-done-mark" data-ok={state === "right" || undefined} aria-hidden="true">
          {state === "right" ? <CheckIcon /> : <CrossIcon />}
        </span>
        <span className="practice-done-words">
          <span className="practice-done-text">
            <RichText text={question.text} />
          </span>{" "}
          <span className="practice-done-topic">
            <b>{STATE_WORDS[state]}</b> · {topic.title}
          </span>
        </span>
        {isFlagged && (
          <>
            <FlagMarkIcon isFilled />
            <span className="sr-only">, flagged</span>
          </>
        )}
        {isSaved && (
          <>
            <BookmarkIcon isFilled />
            <span className="sr-only">, saved</span>
          </>
        )}
        <span className="practice-done-chevron">
          <ChevronUpIcon />
        </span>
      </button>
      {isOpen && (
        <div id={id} role="region" aria-label={`Question ${n}, ${STATE_WORDS[state].toLowerCase()}`} className="practice-done-open">
          <QuestionCard
            question={question}
            context="practice"
            hideSection
            readOnly
            motion="none"
            nextLabel=""
            initial={{ phase: "done", ...checked }}
            onCheck={() => Promise.resolve(checked.result)}
            onNext={noop}
          />
        </div>
      )}
    </li>
  );
}

export function AnswerList({ rows }: { rows: DoneRow[] }) {
  const [show, setShow] = useState<Show>("all");
  const listed = filterRows(rows, show);
  return (
    <section className="practice-done-card practice-done-answers" aria-labelledby="practice-done-answers">
      <h2 id="practice-done-answers" className="practice-done-heading">
        Your answers
      </h2>
      <div role="group" aria-label="Show" className="practice-done-shows">
        {SHOWS.map((name) => (
          <button key={name} type="button" className="practice-done-show" aria-pressed={show === name} onClick={() => setShow(name)}>
            {SHOW_NAMES[name]} {filterRows(rows, name).length}
          </button>
        ))}
      </div>
      {listed.length > 0 ? (
        <ol className="practice-done-list">
          {listed.map((row) => (
            <Row key={row.n} row={row} />
          ))}
        </ol>
      ) : (
        <p className="practice-done-empty" role="status">
          {show === "wrong" ? "Nothing wrong here." : `No ${show} questions in this set.`}
        </p>
      )}
    </section>
  );
}
