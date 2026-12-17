import type { ReactNode } from "react";

const Icon = ({ className, children }: { className: string; children: ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {children}
  </svg>
);

/** The slash draws itself across when the clock is hidden. */
export const Eye = () => (
  <Icon className="mock-eye">
    <path strokeWidth="1.8" d="M1.500 12S5.500 5.500 12 5.500 22.500 12 22.500 12 18.500 18.500 12 18.500 1.500 12 1.500 12z" />
    <circle strokeWidth="1.8" cx="12" cy="12" r="3.200" />
    <path pathLength="1" className="mock-eye-slash" d="M4 4l16 16" />
  </Icon>
);

export const Alert = () => (
  <svg viewBox="0 0 42 36" aria-hidden="true" className="mock-alert">
    <path fill="var(--color-navy)" d="M17.500 2.200a4 4 0 0 1 7 0l16 27.800a4 4 0 0 1-3.500 6H5a4 4 0 0 1-3.500-6z" />
    <path stroke="var(--color-white)" strokeWidth="4" strokeLinecap="round" d="M21 12v9M21 28.300v.1" />
  </svg>
);

export const Bolt = () => (
  <svg viewBox="0 0 14 20" aria-hidden="true" className="mock-bolt">
    <path fill="currentColor" d="M8.500 0 0 11.500h5.500L4.500 20 14 7.500H8z" />
  </svg>
);

export const Triangle = ({ isBack }: { isBack?: boolean }) => (
  <svg viewBox="0 0 10 12" aria-hidden="true" className="mock-triangle" style={isBack ? { rotate: "180deg" } : undefined}>
    <path fill="currentColor" d="M0 0v12l10-6z" />
  </svg>
);

export const Check = () => (
  <Icon className="mock-result">
    <path strokeWidth="4" d="M4 13 9.500 18.500 20 6" />
  </Icon>
);

export const Cross = () => (
  <Icon className="mock-result">
    <path strokeWidth="4" d="M5.500 5.500l13 13M18.500 5.500l-13 13" />
  </Icon>
);
