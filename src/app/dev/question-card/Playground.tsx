"use client";

import "./playground.css";
import { useState, type ReactNode } from "react";
import { postCheck } from "@/components/question/api";
import { KeysPopover } from "@/components/question/KeysPopover";
import { QuestionCard, type QuestionCardProps } from "@/components/question/QuestionCard";
import { ReportHost } from "@/components/report/ReportHost";
import type { CheckResult, QuestionPublic } from "@/components/question/types";

type Props = {
  q1: QuestionPublic;
  multi: QuestionPublic;
  code: QuestionPublic;
  mock: QuestionPublic;
  results: Record<"correct" | "wrong" | "dontKnow", CheckResult>;
};

const never = () => new Promise<CheckResult>(() => {});
const offline = () => Promise.reject(new Error("offline (playground)"));

function Cell({ title, note, className, children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`pg-cell ${className ?? ""}`}>
      <h2 className="pg-title">{title}</h2>
      {note && <p className="pg-note">{note}</p>}
      {children}
    </section>
  );
}

/** The mock's card, wired the way the mock page will: the page owns the flag, the arrows and the buttons. */
function MockCard({ question, readOnly }: { question: QuestionPublic; readOnly?: boolean }) {
  const [isFlagged, setIsFlagged] = useState(true);
  const [turn, setTurn] = useState("none yet");
  return (
    <div
      onKeyDown={({ key }) => {
        if (key === "ArrowLeft") setTurn("previous");
        if (key === "ArrowRight") setTurn("next");
      }}
    >
      <p className="pg-note">
        Page turn: <output>{turn}</output>
      </p>
      <QuestionCard
        question={question}
        context="mock"
        title="Question 23 of 60"
        isFlagged={isFlagged}
        onFlagChange={setIsFlagged}
        pageArrowKeys
        readOnly={readOnly}
        initial={{ selected: [question.options[0].id] }}
        onCheck={offline}
        onNext={() => {}}
        footer={
          <>
            <button type="button" className="qc-secondary" onClick={() => setTurn("previous")}>
              Previous
            </button>
            <button type="button" className="qc-primary" onClick={() => setTurn("next")}>
              Next
            </button>
          </>
        }
      />
    </div>
  );
}

export function Playground({ q1, multi, code, mock, results }: Props) {
  const [saved, setSaved] = useState<string[]>([]);
  const [nextCount, setNextCount] = useState(0);

  const card = (question: QuestionPublic, more: Partial<QuestionCardProps> = {}) => (
    <QuestionCard
      question={question}
      context="q1"
      onCheck={(selected, dontKnow) => postCheck(question.id, selected, dontKnow)}
      onNext={() => setNextCount((n) => n + 1)}
      {...more}
    />
  );
  const done = (result: CheckResult, selected: string[], dontKnow = false) => ({
    phase: "done" as const,
    selected,
    dontKnow,
    result,
  });

  return (
    <main className="qc-page pg">
      <h1 className="qc-title">Question card: every state</h1>
      <p className="qc-subline">Development only. Cards answer the keyboard when focus is inside them (or the first card otherwise).</p>
      <label className="pg-input">
        Text field (keys must do nothing here): <input type="text" placeholder="Type 1, X, Enter…" />
      </label>
      <p role="status" className="pg-note">
        Next pressed {nextCount} times (the playground never navigates).
      </p>

      <div className="pg-grid">
        <Cell title="Rest (live: checks against the mock API)">{card(q1)}</Cell>
        <Cell title="Hover, forced on B" className="pg-hover">{card(q1)}</Cell>
        <Cell title="Selected (C)">{card(q1, { initial: { selected: ["o3"] } })}</Cell>
        <Cell title="Ruled out (A)">{card(q1, { initial: { ruledOut: ["o1"] } })}</Cell>
        <Cell title="Selected + ruled out (C)">{card(q1, { initial: { selected: ["o3"], ruledOut: ["o1", "o3"] } })}</Cell>
        <Cell title="Disabled Check" note="Hover or focus Check answer: “Choose an answer first”.">
          {card(q1, { initial: { ruledOut: ["o4"] } })}
        </Cell>
        <Cell title="Checking (spinner)">{card(q1, { onCheck: never, initial: { selected: ["o3"], phase: "checking" } })}</Cell>
        <Cell title="Still checking… (after 3 s)">
          {card(q1, { onCheck: never, initial: { selected: ["o3"], phase: "checking", isSlow: true } })}
        </Cell>
        <Cell title="Check failed" note="Try again fails again here; it retries once by itself on the online event.">
          {card(q1, { onCheck: offline, initial: { selected: ["o3"], phase: "failed" } })}
        </Cell>
        <Cell title="After check: correct">{card(q1, { initial: done(results.correct, ["o2"]) })}</Cell>
        <Cell title="After check: wrong">{card(q1, { initial: done(results.wrong, ["o3"]) })}</Cell>
        <Cell title="After check: I don't know">{card(q1, { initial: done(results.dontKnow, [], true) })}</Cell>
        <Cell title="Multi: 0 of 2 (live)">{card(multi, { context: "check" })}</Cell>
        <Cell title="Multi: over the limit" note="Tick a third box to replay the flash.">
          {card(multi, { context: "check", initial: { selected: ["m1", "m2"], overLimit: 1 } })}
        </Cell>
        <Cell title="Code question (live)">{card(code, { context: "check" })}</Cell>
        <Cell title="Context: check, question 10 (live)" note="Next reads “See my result →”.">
          {card(q1, { context: "check", isLast: true })}
        </Cell>
        <Cell title="Context: guide (live)" note="No “I don't know”, no Next.">{card(q1, { context: "guide" })}</Cell>
        <Cell title="Context: mock" note={`No check, no explanation. Saved selection: [${saved.join(", ")}]`}>
          {card(q1, { context: "mock", onCheck: offline, onChange: setSaved })}
        </Cell>
        <Cell title="Phone, 375 × 700: sticky action row" note="Scroll inside the frame." className="pg-phone">
          <iframe src="/exams/b2c-commerce-developer" title="Question 1 page at phone width" width={375} height={700} />
        </Cell>
        <Cell title="Mock: title, Flag, page buttons" note="No section. F flags, ← and → go to the page. Previous and Next hide on phones." className="pg-mock">
          <MockCard question={mock} />
        </Cell>
        <Cell title="Mock: read only" note="Flag and F change nothing." className="pg-mock-locked">
          <MockCard question={mock} readOnly />
        </Cell>
      </div>

      <KeysPopover />
      <ReportHost />
    </main>
  );
}
