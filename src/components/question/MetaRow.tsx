"use client";

import { useEffect, useState } from "react";
import { FlagIcon } from "./icons";
import { Tip } from "./Tip";

const NOTE_MS = 1500;

type Props = { section: string; questionRef: string; onReport: (ref: string) => void };

export function MetaRow({ section, questionRef, onReport }: Props) {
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
    <div className="qc-meta">
      <span className="qc-section">{section}</span>
      <div className="qc-meta-end">
        <Tip label={note ?? ""} open={note !== null}>
          <button type="button" className="qc-ref" onClick={copy} aria-label={`Copy reference ${questionRef}`}>
            {questionRef}
          </button>
        </Tip>
        <button type="button" className="qc-report" onClick={() => onReport(questionRef)} aria-label="Report this question">
          <FlagIcon className="qc-report-icon" />
          <span className="qc-report-label">Report</span>
        </button>
      </div>
    </div>
  );
}
