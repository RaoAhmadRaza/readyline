"use client";

import "./playground.css";
import { useState, type ReactNode } from "react";
import { postCheck } from "@/components/question/api";
import { KeysPopover } from "@/components/question/KeysPopover";
import { QuestionCard, type QuestionCardProps } from "@/components/question/QuestionCard";
import { ReportDialogStub } from "@/components/question/ReportDialogStub";
import type { CheckResult, QuestionPublic } from "@/components/question/types";

type Props = {
  q1: QuestionPublic;
  multi: QuestionPublic;
  code: QuestionPublic;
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

export function Playground({ q1, multi, code, results }: Props) {
  const [reportRef, setReportRef] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [nextCount, setNextCount] = useState(0);

  const card = (question: QuestionPublic, more: Partial<QuestionCardProps> = {}) => (
    <QuestionCard
      question={question}
      context="q1"
      onCheck={(selected, dontKnow) => postCheck(question.id, selected, dontKnow)}
      onNext={() => setNextCount((n) => n + 1)}
      onReport={setReportRef}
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
      </div>

      <KeysPopover />
      <ReportDialogStub questionRef={reportRef} onClose={() => setReportRef(null)} />
    </main>
  );
}
