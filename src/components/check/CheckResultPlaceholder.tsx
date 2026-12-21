"use client";

import "@/components/question/question.css";
import "./check.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSession } from "./api";
import { CHECK_LENGTH } from "./machine";
import { readMirror } from "./storage";
import type { CheckSession } from "./types";

type View = { state: "loading" } | { state: "missing" } | { state: "ready"; score: number; isFinished: boolean };

const scoreOf = (session: CheckSession) => session.order.filter((id) => session.answers[id]?.correct).length;

/** Screen 6 replaces this. It reads the finished session (server first, then this device) and shows the raw score. */
export function CheckResultPlaceholder({ exam }: { exam: { slug: string; name: string } }) {
  const [view, setView] = useState<View>({ state: "loading" });
  const examHref = `/exams/${exam.slug}`;

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("session");
    const fromDevice = () => readMirror(exam.slug);
    (id ? getSession(id).catch(fromDevice) : Promise.resolve(fromDevice())).then((session) =>
      setView(session ? { state: "ready", score: scoreOf(session), isFinished: session.status === "finished" } : { state: "missing" }),
    );
  }, [exam.slug]);

  return (
    <main className="check-page check-result">
      <section className="qc-card check-panel" aria-labelledby="result-title">
        <p className="check-result-eyebrow">{exam.name} · Check</p>
        <h1 id="result-title" className="check-panel-title">
          Result coming soon
        </h1>
        <p className="check-panel-text" role="status">
          {view.state === "loading" && "Loading your answers…"}
          {view.state === "missing" && "We couldn't find a finished check on this device."}
          {view.state === "ready" && (
            <>
              Your check: <strong data-testid="raw-score">{view.score}</strong> of {CHECK_LENGTH}
              {view.isFinished ? "." : " so far."}
            </>
          )}
        </p>
        <div className="check-panel-actions">
          <Link href={`${examHref}/check?retake=1`} className="qc-primary">
            Retake with new questions
          </Link>
          <Link href={examHref} className="check-text-link">
            Back to exam
          </Link>
        </div>
      </section>
    </main>
  );
}
