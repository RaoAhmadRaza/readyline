// 24 px line icons, 2 px stroke, round ends. All decorative: the words beside them carry the meaning.
import type { ReactNode } from "react";
import type { ItemKey } from "./items";

const Icon = ({ children, className = "menu-icon" }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {children}
  </svg>
);

const HouseIcon = () => (
  <Icon>
    <path d="M4 10.8 12 4l8 6.8V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
    <path d="M9.5 20.5V14h5v6.5" />
  </Icon>
);
const CalendarIcon = () => (
  <Icon>
    <rect x="4" y="5" width="16" height="15.5" rx="2.5" />
    <path d="M4 10h16M8 3v4M16 3v4" />
  </Icon>
);
const BookIcon = () => (
  <Icon>
    <path d="M12 6.5C10 5 7 4.6 3.5 5v13.5c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.500V5C17 4.6 14 5 12 6.500zM12 6.500V20" />
  </Icon>
);
const PencilIcon = () => (
  <Icon>
    <path d="M4 20l1-4.500L16.3 4.200a1.8 1.8 0 0 1 2.5 0l1 1a1.8 1.8 0 0 1 0 2.500L8.5 19 4 20zM14 6.500l3.5 3.5" />
  </Icon>
);
const ClockIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.500V12l3 2" />
  </Icon>
);

export const ITEM_ICON: Record<ItemKey, () => React.JSX.Element> = {
  home: HouseIcon,
  plan: CalendarIcon,
  guide: BookIcon,
  practice: PencilIcon,
  mocks: ClockIcon,
};

export const ChevronIcon = () => (
  <Icon className="menu-chevron">
    <path d="m6 9.5 6 6 6-6" />
  </Icon>
);
export const TickIcon = () => (
  <Icon className="menu-tick">
    <path d="m5 12.5 4.5 4.500L19 7.5" />
  </Icon>
);
export const CloseIcon = () => (
  <Icon className="menu-close-icon">
    <path d="M7 7l10 10M17 7 7 17" />
  </Icon>
);
