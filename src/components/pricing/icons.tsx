// Line icons for /pricing, drawn like the site's others (24 px grid, round stroke, currentColor).
type IconProps = { className?: string };

const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 1.8 } as const;

export const TickIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth={2.6}>
    <path d="m6.5 12.5 3.5 3.5 7.5-8" />
  </svg>
);

export const ShieldReturnIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke}>
    <path d="M12 2.8 4.5 5.5v6c0 4.6 3.1 8.2 7.5 9.7 4.4-1.5 7.5-5.1 7.5-9.7v-6z" />
    <path d="M9.2 9.6h4.3a2.6 2.6 0 0 1 0 5.2h-2.2M9.2 9.6l1.7-1.7M9.2 9.6l1.7 1.7" />
  </svg>
);

export const ReceiptIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke}>
    <path d="M5.5 2.5h13v19l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5z" />
    <path d="M8.5 7.5h7M8.5 11h7M8.5 14.5h4" />
  </svg>
);

export const ChevronIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth={2.2}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
