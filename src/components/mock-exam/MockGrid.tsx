"use client";

import { memo, useRef, useState, type KeyboardEvent } from "react";
import { squareLabel } from "./logic";

type MockGridProps = {
  total: number;
  current: number;
  answered: ReadonlySet<number>;
  flagged: ReadonlySet<number>;
  onGo: (n: number) => void;
};

const STEP: Record<string, (columns: number) => number> = {
  ArrowLeft: () => -1,
  ArrowRight: () => 1,
  ArrowUp: (columns) => -columns,
  ArrowDown: (columns) => columns,
};

/** The numbered squares and their legend: beside the card on desktop, in the sheet on phones. One Tab stop. */
export const MockGrid = memo(function MockGrid({ total, current, answered, flagged, onGo }: MockGridProps) {
  const grid = useRef<HTMLDivElement>(null);
  /** Where the arrow keys went; back to the current question when the focus leaves. */
  const [focused, setFocused] = useState<number | null>(null);
  const tabStop = focused ?? current;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const columns = getComputedStyle(grid.current!).gridTemplateColumns.split(" ").length;
    const to = event.key === "Home" ? 1 : event.key === "End" ? total : STEP[event.key] ? tabStop + STEP[event.key](columns) : null;
    if (to === null) return;
    event.preventDefault();
    if (to < 1 || to > total) return;
    grid.current!.querySelector<HTMLElement>(`[data-n="${to}"]`)?.focus();
  }

  return (
    <nav aria-label="Questions" className="mock-exam-questions">
      <div
        ref={grid}
        className="mock-exam-grid"
        onKeyDown={onKeyDown}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(null)}
      >
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="mock-exam-square"
            data-n={n}
            data-pad={n < 10 || undefined}
            data-answered={answered.has(n) || undefined}
            data-flagged={flagged.has(n) || undefined}
            aria-label={squareLabel(n, answered.has(n), flagged.has(n))}
            aria-current={n === current || undefined}
            tabIndex={n === tabStop ? 0 : -1}
            onFocus={() => setFocused(n)}
            onClick={() => onGo(n)}
          >
            {/* "01" on screen: CSS adds the zero, so the text still matches the button's name. */}
            {n}
          </button>
        ))}
      </div>
      <ul className="mock-exam-legend">
        <LegendItem look="answered" label="Answered" count={answered.size} />
        <LegendItem look="flagged" label="Flagged" count={flagged.size} />
        <LegendItem look="blank" label="Blank" count={total - answered.size} />
      </ul>
    </nav>
  );
});

function LegendItem({ look, label, count }: { look: "answered" | "flagged" | "blank"; label: string; count: number }) {
  return (
    <li>
      <span className="mock-exam-sample" data-look={look} aria-hidden="true" />
      {label} <span className="mock-exam-count">{count}</span>
    </li>
  );
}
