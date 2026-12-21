"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloudShape } from "@/components/hero/Clouds";
import { postCheck } from "./api";
import { KeysPopover } from "./KeysPopover";
import { QuestionCard } from "./QuestionCard";
import { ReportDialogStub } from "./ReportDialogStub";
import type { QuestionPublic } from "./types";

type Props = { exam: string; question: QuestionPublic; checkHref: string };

const CLOUDS = [
  { left: "-4%", top: "30%", width: "15%" },
  { left: "86%", top: "11%", width: "13%", flip: true },
  { left: "87%", top: "78%", width: "12%" },
];

/** The exam page's question 1: heading, the card and the Keys link. No header or footer here. */
export function TryQuestionOne({ exam, question, checkHref }: Props) {
  const router = useRouter();
  const [reportRef, setReportRef] = useState<string | null>(null);

  return (
    <section id="question-1" className="qc-page" aria-labelledby="question-1-title">
      <div className="qc-clouds" aria-hidden="true">
        {CLOUDS.map((cloud) => (
          <CloudShape key={cloud.left} {...cloud} />
        ))}
      </div>
      <div className="qc-col">
        <p className="qc-eyebrow">{exam} · Question 1</p>
        <div className="qc-title-row">
          <h1 id="question-1-title" className="qc-title">
            Try question 1
          </h1>
          <span className="qc-sticker" aria-hidden="true">
            free · no sign-up
          </span>
        </div>
        <p className="qc-subline">Pick an answer. Then see why every option is right or wrong.</p>
        <QuestionCard
          question={question}
          context="q1"
          onCheck={(selected, dontKnow) => postCheck(question.id, selected, dontKnow)}
          onNext={() => router.push(checkHref)}
          onReport={setReportRef}
        />
        <KeysPopover />
      </div>
      <ReportDialogStub questionRef={reportRef} onClose={() => setReportRef(null)} />
    </section>
  );
}
