import type { CSSProperties } from "react";
import { homeDemo, weekDays } from "@/data/homeDemo";
import { HomeCard } from "./HomeCard";
import { TipSlot } from "./TipSlot";

/** Counts study days, never a streak. With every task done the label shows the count for two seconds (CSS). */
export const WeekCard = ({ isAllDone }: { isAllDone: boolean }) => (
  <HomeCard id="week" isDone={isAllDone}>
    <ul className="home-days">
      {weekDays.map(({ name, short, isToday, state, status, tip }, i) => (
        <TipSlot as="li" key={name} at={(i + 0.5) / weekDays.length} tip={tip} className="home-day">
          <span aria-hidden="true" className="home-day-name">
            {short.slice(0, 2)}
            <span>{short.slice(2)}</span>
          </span>
          <span aria-hidden="true" data-state={state} data-today={isToday || undefined} className="home-square" style={{ "--i": i } as CSSProperties}>
            <i />
            {isToday && (
              <>
                <svg viewBox="0 0 64 64" className="home-ring">
                  <rect pathLength="1" x="2" y="2" width="60" height="60" rx="18" />
                </svg>
                <svg viewBox="0 0 24 24" className="home-sparkle">
                  <path d="M12 1.500 14.600 9.400 22.500 12 14.600 14.600 12 22.500 9.400 14.600 1.500 12 9.400 9.400Z" />
                </svg>
              </>
            )}
          </span>
          <span className="sr-only">
            {name}
            {isToday && ", today"}, {status}
          </span>
        </TipSlot>
      ))}
    </ul>
    <p className="home-note home-week-note">
      <span>studied this week</span>
      <span aria-hidden="true">{homeDemo.week.studied.length} days this week</span>
    </p>
  </HomeCard>
);
