import type { ReactNode } from "react";

/** A line that opens to show the days behind it. */
export const Fold = ({ range, label, children }: { range: string; label: string; children: ReactNode }) => (
  <details className="my-plan-fold">
    <summary>
      <span className="my-plan-range">{range}</span>
      <span>{label}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="my-plan-chevron">
        <path d="m6 9.5 6 6 6-6" />
      </svg>
    </summary>
    {children}
  </details>
);
