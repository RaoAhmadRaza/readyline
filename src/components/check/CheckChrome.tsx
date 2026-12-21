"use client";

import Link from "next/link";
import { useId } from "react";
import { KeysPopover } from "@/components/question/KeysPopover";
import { CHECK_LENGTH, segmentState } from "./machine";
import type { CheckSession } from "./types";

const CHECK_KEYS = [["N / Enter", "Next question (after checking)"]] as const;

function ArrowLeft() {
  return (
    <svg viewBox="0 0 24 24" className="check-leave-icon" aria-hidden="true">
      <path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The check hides the site header, like an exam: Leave, what this is, and the keys. */
export function CheckTopBar({ examName, examHref, position }: { examName: string; examHref: string; position: number | null }) {
  return (
    <header className="check-bar">
      <nav aria-label="Check">
        {/* No confirm: every answer is already saved on this device. */}
        <Link href={`${examHref}?saved=1`} className="check-leave" aria-label="Leave the check">
          <ArrowLeft />
          <span className="check-leave-label">Leave</span>
        </Link>
      </nav>
      <p className="check-context">
        <span className="check-context-wide">{examName} · Check</span>
        <span className="check-context-narrow" aria-hidden="true">
          Check{position ? ` · ${position}/${CHECK_LENGTH}` : ""}
        </span>
      </p>
      <div className="check-bar-end">
        <KeysPopover extraKeys={CHECK_KEYS} side="bottom" align="end" className="qc-keys check-keys" />
      </div>
    </header>
  );
}

export function CheckProgress({ session, view, isStorageBlocked }: { session: CheckSession | null; view: number; isStorageBlocked: boolean }) {
  const labelId = useId();
  const position = view + 1;
  return (
    <div className="check-progress-wrap">
      <div
        className="check-progress"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={CHECK_LENGTH}
        aria-valuenow={position}
        aria-valuetext={`Question ${position} of ${CHECK_LENGTH}`}
        aria-labelledby={labelId}
      >
        <ol className="check-segments" aria-hidden="true">
          {Array.from({ length: CHECK_LENGTH }, (_, i) => (
            <li key={i} data-state={session ? segmentState(session, i) : i === 0 ? "current" : "upcoming"} />
          ))}
        </ol>
        <span id={labelId} className="check-count">
          Question {position} of {CHECK_LENGTH}
        </span>
      </div>
      {isStorageBlocked && <p className="check-storage-note">This browser won&apos;t keep your progress if you close it.</p>}
    </div>
  );
}

/** Same outline as a real four-option card, so nothing jumps when the question arrives. No shimmer: calm. */
export function CheckSkeleton() {
  return (
    <div className="qc-card check-skeleton" aria-hidden="true">
      <div className="check-sk-meta">
        <span className="check-sk-line" style={{ width: "26%" }} />
        <span className="check-sk-line" style={{ width: "18%" }} />
      </div>
      <div className="check-sk-text">
        <span className="check-sk-line check-sk-tall" style={{ width: "92%" }} />
        <span className="check-sk-line check-sk-tall" style={{ width: "64%" }} />
        <span className="check-sk-line check-sk-tall check-sk-phone" style={{ width: "48%" }} />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="check-sk-option" />
      ))}
      <div className="check-sk-actions">
        <span className="check-sk-line" style={{ width: "18%" }} />
        <span className="check-sk-pill" />
      </div>
    </div>
  );
}

export function RetakeCard({ session, examHref, onStart }: { session: CheckSession; examHref: string; onStart: () => void }) {
  return (
    <section className="qc-card check-panel" aria-labelledby="retake-title">
      <h1 id="retake-title" className="check-panel-title" tabIndex={-1}>
        Retake the check
      </h1>
      <p className="check-panel-text">
        {session.repeatOfVersion ? "You have done both versions. This retake repeats version A." : "New questions this time."}
      </p>
      <div className="check-panel-actions">
        <button type="button" className="qc-primary" onClick={onStart}>
          Start
        </button>
        <Link href={examHref} className="check-text-link">
          Back to exam
        </Link>
      </div>
    </section>
  );
}
