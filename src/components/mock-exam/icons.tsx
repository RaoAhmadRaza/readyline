import type { ReactNode } from "react";

const Line = ({ size, children }: { size: number; children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={(1.75 * 24) / size} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const eye = (
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>
);

export const EyeIcon = () => <Line size={20}>{eye}</Line>;
export const EyeOffIcon = () => (
  <Line size={20}>
    {eye}
    <path d="m4 20 16-16" />
  </Line>
);
export const ChevronUpIcon = () => (
  <Line size={16}>
    <path d="m5 15.5 7-7 7 7" />
  </Line>
);
export const CloseIcon = () => (
  <Line size={20}>
    <path d="M5 5l14 14M19 5 5 19" />
  </Line>
);
