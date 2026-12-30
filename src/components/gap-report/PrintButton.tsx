"use client";

export const PrintButton = () => (
  <button type="button" className="gap-report-print" onClick={() => window.print()}>
    Print or save as PDF
  </button>
);
