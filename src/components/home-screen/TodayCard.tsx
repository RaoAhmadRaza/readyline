import { taskView, todayTitle, tomorrowLine, type HomeFacts } from "./logic";
import { TaskRow } from "./TaskRow";
import { TaskTicks } from "./TaskTicks";

type TodayCardProps = {
  facts: HomeFacts;
  /** False when another card leads the page: then a smaller heading and no mint button. */
  isMain: boolean;
};

export function TodayCard({ facts, isMain }: TodayCardProps) {
  const { tasks, exam, today, tomorrowMinutes } = facts;
  const nextId = isMain ? tasks.find(({ isDone }) => !isDone)?.id : undefined;
  const doneIds = tasks.filter(({ isDone }) => isDone).map(({ id }) => id);
  const isAllDone = doneIds.length === tasks.length;
  const tomorrow = isAllDone ? tomorrowLine(tomorrowMinutes) : null;
  const Heading = isMain ? "h1" : "h2";
  return (
    <section className="hs-card" aria-labelledby="hs-today">
      <TaskTicks scope={`${exam.slug} ${today}`} doneIds={doneIds}>
        {!isAllDone && <p className="hs-label">Today</p>}
        <Heading id="hs-today" tabIndex={isMain ? -1 : undefined} data-home-title={isMain ? "" : undefined} className={isMain ? "hs-title" : "hs-heading"}>
          {todayTitle(tasks)}
        </Heading>
        <ul className="hs-tasks">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={taskView(task, exam)} isNext={task.id === nextId} />
          ))}
        </ul>
        {tomorrow && <p className="hs-tomorrow">{tomorrow}</p>}
      </TaskTicks>
    </section>
  );
}
