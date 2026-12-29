// Line icons of the home screen, in the site's stroke style. All decorative. Task icons come from the plan.
export const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="hs-arrow">
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </svg>
);

/** A navy tick in a mint circle. The path is one long, so CSS can draw it. */
export const DoneIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="hs-tick">
    <circle cx="12" cy="12" r="12" fill="var(--color-chartreuse)" />
    <path d="m7 12.5 3.2 3.2L17 9" pathLength={1} fill="none" stroke="var(--color-navy)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="hs-clock">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const CrossIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="hs-cross">
    <path d="M7 7l10 10M17 7 7 17" />
  </svg>
);
