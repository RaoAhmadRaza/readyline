type IconProps = { className?: string };

const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const CheckIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth="3.6">
    <path data-check d="m4 13 5 5L20 6" />
  </svg>
);

export const RetryIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth="2.6">
    <path d="M5 13a7.5 7.5 0 1 0 2.4-6.2M7 2.5v4.6h4.6" />
  </svg>
);

export const ExternalIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth="2.6">
    <path d="M7 17 17 7M8.5 7H17v8.5" />
  </svg>
);

export const ArrowIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth="2.8">
    <path d="M3 12h17M13.5 5.5 20 12l-6.5 6.5" />
  </svg>
);

/** The ticker's eight-armed separator. */
export const StarIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth="3.4">
    <path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3 5.3 18.7" />
  </svg>
);

/** Signal, wifi and battery, as on a real status bar. */
export const StatusIcons = () => (
  <svg viewBox="0 0 90 18" width="90" height="18" fill="currentColor" aria-hidden="true">
    <rect y="11" width="4" height="6" rx="1" />
    <rect x="6" y="8" width="4" height="9" rx="1" />
    <rect x="12" y="5" width="4" height="12" rx="1" />
    <rect x="18" y="1" width="4" height="16" rx="1" />
    <path d="M42 13.2a3 3 0 0 1 3.9 0L44 15.6zM38.6 9.6a8 8 0 0 1 10.8 0l-1.7 2a5.4 5.4 0 0 0-7.4 0zM35.2 5.9a13 13 0 0 1 17.6 0L51 8a10.4 10.4 0 0 0-14 0z" />
    <rect x="62.8" y="2.8" width="22.4" height="12.4" rx="3.6" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
    <rect x="65" y="5" width="18" height="8" rx="1.8" />
    <path d="M87 7v4c1.2-.3 2-1 2-2s-.8-1.700-2-2z" opacity="0.6" />
  </svg>
);
