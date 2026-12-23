"use client";

import { openReport, ReportHost } from "@/components/report/ReportHost";

/** Reports a question by its code, for a learner who no longer has it on screen. */
export function ReportQuestion() {
  return (
    <>
      <button type="button" className="contact-report" onClick={(event) => openReport({ kind: "manual" }, event.currentTarget)}>
        Report a question
      </button>
      <ReportHost />
    </>
  );
}
