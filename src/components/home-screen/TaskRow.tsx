import { TASK_ICON } from "@/components/plan-preview/icons";
import { GoLink } from "./GoLink";
import { ArrowIcon, DoneIcon } from "./icons";
import type { TaskView } from "./logic";

const Minutes = ({ minutes, className }: { minutes: number; className: string }) => (
  <span className={className}>
    <span aria-hidden="true">{minutes}&nbsp;min</span>
    <span className="sr-only">
      {minutes} {minutes === 1 ? "minute" : "minutes"}
    </span>
  </span>
);

type TaskRowProps = {
  task: TaskView;
  /** The one to do now: it has the mint button. */
  isNext: boolean;
};

export function TaskRow({ task, isNext }: TaskRowProps) {
  const { id, type, isDone, name, detail, minutes, button, href } = task;
  const Icon = TASK_ICON[type];
  const words = (
    <span className="hs-task-words">
      <span className="hs-task-name">{name}</span>
      <span className="sr-only">, </span>
      <span className="hs-task-detail">
        {isDone && <span aria-hidden="true">&nbsp;· </span>}
        {detail}
        {!isDone && (
          <span className="hs-task-inline">
            <span aria-hidden="true">&nbsp;· </span>
            <span className="sr-only">, </span>
            <Minutes minutes={minutes} className="" />
          </span>
        )}
      </span>
    </span>
  );

  if (isDone) {
    return (
      <li className="hs-task hs-row hs-row-done" data-task={id}>
        <span className="hs-task-mark">
          <span className="hs-task-icon">
            <Icon />
          </span>
          <DoneIcon />
        </span>
        {words}
        <span className="sr-only">. Done.</span>
      </li>
    );
  }

  const inside = (
    <>
      <span className="hs-task-icon">
        <Icon />
      </span>
      {words}
      <span className="sr-only hs-task-comma">, </span>
      <Minutes minutes={minutes} className="hs-task-minutes" />
    </>
  );
  if (!isNext) {
    return (
      <li className="hs-task" data-task={id}>
        <GoLink href={href} className="hs-row hs-row-open">
          {inside}
          <ArrowIcon />
        </GoLink>
      </li>
    );
  }
  return (
    <li className="hs-task hs-row hs-row-next" data-task={id}>
      {inside}
      <GoLink href={href} className="hs-button">
        {button}
      </GoLink>
    </li>
  );
}
