import { DoneIcon } from "@/components/home-screen/icons";
import type { WeekTask } from "./logic";

type TickProps = { task: WeekTask; isDone: boolean; onTick: (isDone: boolean) => void };

/** A box for reading. Everything else has a mark that fills by itself. */
export function Tick({ task, isDone, onTick }: TickProps) {
  if (!task.isByHand) {
    return (
      <span className="my-plan-tick">
        {isDone ? <DoneIcon /> : <span className="my-plan-mark" />}
        <span className="sr-only">{isDone ? "Done." : "Not done yet."}</span>
      </span>
    );
  }
  return (
    <label className="my-plan-tick">
      <input type="checkbox" checked={isDone} onChange={(event) => onTick(event.target.checked)} aria-label={`I've read ${task.detail}`} />
      {isDone ? <DoneIcon /> : <span className="my-plan-box" />}
    </label>
  );
}
