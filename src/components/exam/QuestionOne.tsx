"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postCheck } from "@/components/question/api";
import { QuestionCard } from "@/components/question/QuestionCard";
import { ReportDialogStub } from "@/components/question/ReportDialogStub";
import type { QuestionPublic } from "@/components/question/types";
import { forgetQ1, nextStep, readDeviceState, writeDeviceState, type ExamDeviceState } from "./deviceState";
import { useExamState } from "./useExamState";

type Answered = NonNullable<ExamDeviceState["q1"]>;
type Props = { slug: string; question: QuestionPublic; answered?: Answered };

const SUBLINE = "10 questions · every section · no timer · no account";

const asInitial = ({ selected, dontKnow, result }: Answered) => ({ phase: "done" as const, selected, dontKnow, result });

/**
 * Question 1. A guest who answered it before gets the card already checked, from this device's storage.
 * `answered` comes from the server instead after a form post without JavaScript.
 */
export function QuestionOne({ slug, question, answered }: Props) {
  const router = useRouter();
  const name = useExamState(slug);
  const step = nextStep(slug, name);
  const [restored, setRestored] = useState<Answered | null>(null);
  const [round, setRound] = useState(0);
  const [reportRef, setReportRef] = useState<string | null>(null);

  // Storage only exists in the browser, so a returning guest's answer is restored after hydration.
  useEffect(() => {
    if (answered) return;
    const { q1 } = readDeviceState(slug);
    if (!q1) return;
    setRestored(q1); // eslint-disable-line react-hooks/set-state-in-effect -- one read of browser storage
    setRound((n) => n + 1);
  }, [slug, answered]);

  const check = async (selected: string[], dontKnow: boolean) => {
    const result = await postCheck(question.id, selected, dontKnow);
    writeDeviceState(slug, { ...readDeviceState(slug), q1: { selected, dontKnow, result } });
    return result;
  };

  const answerAgain = () => {
    forgetQ1(slug);
    setRestored(null);
    setRound((n) => n + 1);
  };

  const shown = answered ?? restored;

  return (
    <>
      <QuestionCard
        key={round}
        question={question}
        context="q1"
        initial={shown ? asInitial(shown) : undefined}
        nextLabel={step.label}
        nextSubline={name === "none" || name === "q1" ? SUBLINE : undefined}
        onAnswerAgain={restored ? answerAgain : undefined}
        onCheck={check}
        onNext={() => router.push(step.href)}
        onReport={setReportRef}
      />
      <ReportDialogStub questionRef={reportRef} onClose={() => setReportRef(null)} />
    </>
  );
}
