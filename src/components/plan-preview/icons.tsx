// 16 px line icons for the plan preview, drawn in the site's 1.75 px stroke style. All decorative.
import type { Task } from "@/lib/planBuilder";

const Line = ({ children, className = "pp-icon" }: { children: React.ReactNode; className?: string }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {children}
  </svg>
);

export const BookIcon = () => (
  <Line>
    <path d="M12 6.5c-2-1.6-4.8-2-8-1.5v13c3.2-.5 6 0 8 1.5 2-1.5 4.8-2 8-1.5V5c-3.2-.5-6-.1-8 1.5zM12 6.5v13" />
  </Line>
);

export const TargetIcon = () => (
  <Line>
    <circle cx="11" cy="13" r="7.5" />
    <circle cx="11" cy="13" r="3.5" />
    <path d="M11 13 20 4M16.5 4H20v3.5" />
  </Line>
);

export const ReviewsIcon = () => (
  <Line>
    <path d="M19.5 12a7.5 7.5 0 0 1-13.2 4.9M4.5 12a7.5 7.5 0 0 1 13.2-4.9" />
    <path d="M18 3.5v3.8h-3.8M6 20.5v-3.8h3.8" />
  </Line>
);

export const ClipboardIcon = () => (
  <Line>
    <rect x="5" y="4.5" width="14" height="16" rx="2" />
    <path d="M9 4.5V3h6v1.5M8.5 11h7M8.5 15h5" />
  </Line>
);

export const CalendarIcon = () => (
  <Line className="pp-icon-lg">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Line>
);

export const TASK_ICON: Record<Task["type"], () => React.JSX.Element> = {
  read: BookIcon,
  drill: TargetIcon,
  reviews: ReviewsIcon,
  mock: ClipboardIcon,
};

/** Tangerine triangle with a white mark: the alert icon for the time check and errors. */
export const AlertIcon = () => (
  <svg viewBox="0 0 24 22" width="22" height="20" aria-hidden="true" className="pp-alert">
    <path fill="var(--color-tangerine)" d="M10.3 1.5a2 2 0 0 1 3.4 0l9.6 16.6A2 2 0 0 1 21.6 21H2.4a2 2 0 0 1-1.7-2.9z" />
    <path stroke="#fff" strokeWidth="2.4" strokeLinecap="round" d="M12 7.5v5.5M12 16.8v.1" />
  </svg>
);

/** A mint circle with a navy check. */
export const TickIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="pp-tick">
    <circle cx="12" cy="12" r="12" fill="var(--color-chartreuse)" />
    <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="var(--color-navy)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
