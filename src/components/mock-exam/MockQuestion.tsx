"use client";

import { memo } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import type { MockQuestion as Question } from "./types";

type MockQuestionProps = {
  n: number;
  total: number;
  question: Question;
  selected: string[];
  isFlagged: boolean;
  onAnswer: (n: number, selected: string[]) => void;
  onFlag: (n: number, isFlagged: boolean) => void;
  onGo: (n: number) => void;
};

/** A mock never checks an answer: the card has no Check button in this context. */
const neverChecked = () => Promise.reject(new Error("A mock doesn't check answers"));

/** The only place that knows the shared card's props. */
export const MockQuestion = memo(function MockQuestion({ n, total, question, selected, isFlagged, onAnswer, onFlag, onGo }: MockQuestionProps) {
  const isFirst = n === 1;
  const isLast = n === total;
  return (
    <QuestionCard
      question={question}
      context="mock"
      title={`Question ${n} of ${total}`}
      isFlagged={isFlagged}
      onFlagChange={(next) => onFlag(n, next)}
      pageArrowKeys
      initial={{ selected }}
      onChange={(next) => onAnswer(n, next)}
      onCheck={neverChecked}
      onNext={() => onGo(n + 1)}
      footer={
        <>
          <button type="button" className="qc-secondary" aria-disabled={isFirst || undefined} onClick={() => !isFirst && onGo(n - 1)}>
            Previous
          </button>
          <button type="button" className="qc-primary" aria-disabled={isLast || undefined} onClick={() => !isLast && onGo(n + 1)}>
            Next
          </button>
        </>
      }
    />
  );
});
