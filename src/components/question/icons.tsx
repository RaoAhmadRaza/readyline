import type { ReactNode } from "react";

export { CheckIcon } from "@/components/explained/icons";

const Line = ({ className, children, width = 2 }: { className?: string; children: ReactNode; width?: number }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {children}
  </svg>
);

export const FlagIcon = ({ className }: { className?: string }) => (
  <Line className={className}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Line>
);

/** Outlined, or filled once the question is flagged. */
export const FlagMarkIcon = ({ isFilled }: { isFilled: boolean }) => (
  <Line className="qc-flag-icon">
    <path d="M5 21V4M5 4h13l-2.500 4.500 2.500 4.500H5" fill={isFilled ? "currentColor" : "none"} />
  </Line>
);

/** Outlined, or filled once the question is saved. */
export const BookmarkIcon = ({ isFilled }: { isFilled: boolean }) => (
  <Line className="qc-flag-icon">
    <path d="M6.5 4h11v16.500L12 16l-5.500 4.500z" fill={isFilled ? "currentColor" : "none"} />
  </Line>
);

/** ⊘. The disc fills navy when the option is ruled out (see .qc-ruleout). */
export const RuleOutIcon = () => (
  <Line className="qc-ruleout-icon">
    <circle className="qc-ruleout-disc" cx="12" cy="12" r="9" />
    <path d="M5.8 18.2 18.2 5.8" />
  </Line>
);

export const CrossIcon = ({ className }: { className?: string }) => (
  <Line className={className} width={3.2}>
    <path d="M7 7l10 10M17 7 7 17" />
  </Line>
);

export const InfoIcon = ({ className }: { className?: string }) => (
  <Line className={className} width={2.4}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 11v6M12 7.5v.1" />
  </Line>
);

export const KeyboardIcon = ({ className }: { className?: string }) => (
  <Line className={className} width={1.8}>
    <rect x="2.5" y="6" width="19" height="12" rx="2" />
    <path d="M6 9.5h.01M9.3 9.5h.01M12.6 9.5h.01M15.9 9.5h.01M18 9.5h.01M6 12.5h.01M18 12.5h.01M9 15h6" />
  </Line>
);

export const Spinner = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="qc-spinner">
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
    <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
