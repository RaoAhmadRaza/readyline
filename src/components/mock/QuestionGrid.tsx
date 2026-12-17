import { useRef, type KeyboardEvent } from "react";
import { GridSquare } from "./GridSquare";
import { lookOf, nameOf, QUESTION_COUNT, type MockState } from "./mockDemo";
import { useRing } from "./motion/ring";

const COLUMNS = 10;
const ROWS = Array.from({ length: QUESTION_COUNT / COLUMNS }, (_, row) => row * COLUMNS);

type Props = { state: MockState; onOpen: (n: number) => void; onMove: (n: number) => void; onFlag: () => void };

/** The question grid. One square is in the tab order; arrows move it and the ring together. */
export function QuestionGrid({ state, onOpen, onMove, onFlag }: Props) {
  const grid = useRef<HTMLDivElement>(null);
  const ring = useRing(grid, state.current, state.isTravelling);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.altKey || (event.ctrlKey && !["Home", "End"].includes(event.key))) return;
    if (event.key.toLowerCase() === "f") return onFlag();
    const columns = getComputedStyle(grid.current!).gridTemplateColumns.split(" ").length; // five on phones
    const before = event.ctrlKey ? state.current - 1 : (state.current - 1) % columns; // Home and End: the row, or with Ctrl the grid
    const after = (event.ctrlKey ? QUESTION_COUNT : columns) - 1 - before;
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns, Home: -before, End: after };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = state.current + step;
    if (next < 1 || next > QUESTION_COUNT) return;
    onMove(next);
    grid.current!.querySelector<HTMLElement>(`[data-square="${next}"]`)!.focus({ preventScroll: true });
  };

  return (
    <div ref={grid} role="grid" aria-label="Questions" className="mock-grid" onKeyDown={onKeyDown}>
      {ROWS.map((start) => (
        <div key={start} role="row" className="contents">
          {state.squares.slice(start, start + COLUMNS).map((square) => (
            <GridSquare key={square.n} n={square.n} look={lookOf(square, state)} name={nameOf(square, state)} isCurrent={square.n === state.current} onOpen={onOpen} />
          ))}
        </div>
      ))}
      {/* One wrapper each: GSAP places it, CSS breathes it, and a reconnect pulses it. */}
      <div ref={ring} aria-hidden="true" className="mock-ring">
        <div className="mock-ring-breathe">
          <svg className="mock-ring-draw">
            <rect pathLength="1" width="100%" height="100%" rx="15" />
          </svg>
        </div>
      </div>
    </div>
  );
}
