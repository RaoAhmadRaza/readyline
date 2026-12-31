import { GoLink } from "@/components/home-screen/GoLink";
import { TASK_ICON } from "@/components/plan-preview/icons";
import type { WeekTask } from "./logic";
import { Tick } from "./Tick";

type PlanTaskProps = { task: WeekTask; isDone: boolean; onTick: (isDone: boolean) => void };

/** One task of a day card: its words open the right place, and beside them is the tick. */
export function PlanTask({ task, isDone, onTick }: PlanTaskProps) {
  const Icon = TASK_ICON[task.type];
  return (
    <div className="my-plan-task" data-done={isDone || undefined}>
      <GoLink href={task.href} className="my-plan-words">
        <Icon />
        <span>
          <b>{task.name}</b>
          <span className="sr-only">, </span>
          <span className="my-plan-detail">{task.detail}</span>
          <span className="sr-only">, </span>
          <span className="my-plan-minutes">{task.minutes} min</span>
        </span>
      </GoLink>
      <Tick task={task} isDone={isDone} onTick={onTick} />
    </div>
  );
}
