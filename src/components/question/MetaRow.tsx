"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { shownReported, subscribeReported } from "@/components/report/device";
import { CheckIcon, FlagIcon } from "./icons";
import { Tip } from "./Tip";

const NOTE_MS = 1500;

type Props = {
  section?: string;
  /** "Question 23 of 60" */
  title?: string;
  questionRef: string;
  onReport: (button: HTMLButtonElement) => void;
  /** The Flag button. Beside it, Report is a word without its own flag icon. */
  flag?: ReactNode;
  /** The Save button, in practice. */
  save?: ReactNode;
  /** "Review · 3 days later" */
  review?: string;
};

const NONE = {};

export function MetaRow({ section, title, questionRef, onReport, flag, save, review }: Props) {
  /** Reported from this device in the last 24 hours. */
  const isReported = questionRef in useSyncExternalStore(subscribeReported, shownReported, () => NONE);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  const copy = () =>
    navigator.clipboard.writeText(questionRef).then(
      () => setNote("Copied"),
      () => setNote("Couldn't copy"),
    );

  return (
    <div className="qc-meta" data-flag={flag ? true : undefined} data-save={save ? true : undefined}>
      {title ? (
        <div>
          <h2 className="qc-heading">{title}</h2>
          {section && <span className="qc-section">{section}</span>}
        </div>
      ) : review ? (
        <div className="qc-meta-start">
          {section && <span className="qc-section">{section}</span>}
          <span className="qc-review">{review}</span>
        </div>
      ) : (
        section && <span className="qc-section">{section}</span>
      )}
      <div className="qc-meta-end">
        <Tip label={note ?? ""} open={note !== null}>
          <button type="button" className="qc-ref" onClick={copy} aria-label={`Copy reference ${questionRef}`}>
            {questionRef}
          </button>
        </Tip>
        {isReported ? (
          <span role="status" tabIndex={-1} className="qc-reported">
            <span className="qc-reported-mark">
              <CheckIcon />
            </span>
            <span className="qc-reported-label">Reported</span>
          </span>
        ) : (
          <button type="button" className="qc-report" onClick={(event) => onReport(event.currentTarget)} aria-label="Report this question">
            {!flag && <FlagIcon className="qc-report-icon" />}
            <span className="qc-report-label">Report</span>
          </button>
        )}
        {save}
        {flag}
      </div>
    </div>
  );
}
