"use client";

import { Popover } from "@base-ui/react/popover";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import type { PlanDay, Task } from "@/lib/planBuilder";
import { cardDate, dayLabel, gatedTaskLabel, rangeLabel, taskParts } from "./format";
import { TASK_ICON } from "./icons";
import { LcdText } from "./SummaryCard";

/** What the card shows: short words ("App dev", "15 q"). Screen readers get gatedTaskLabel instead. */
function shownText(task: Task) {
  const { type, detail } = taskParts(task);
  return (
    <>
      <b>{type}</b>
      {detail.map((part) => ` · ${part}`).join("")}
    </>
  );
}

/** Drill, Reviews and Mock need an account: a tap opens an honest note anchored to the task, nothing is hidden. */
function GatedTask({ task, onKeepFree }: { task: Task; onKeepFree: () => void }) {
  const Icon = TASK_ICON[task.type];
  // Closed by "Keep this plan free": focus goes to the email field, not back to this task.
  const isToOffer = useRef(false);
  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (open) isToOffer.current = false;
      }}
    >
      <Popover.Trigger className="pp-task pp-task-gated">
        <Icon />
        <span className="pp-task-text" aria-hidden="true">
          {shownText(task)}
        </span>
        <span className="sr-only">{gatedTaskLabel(task)}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" sideOffset={10} collisionPadding={12} className="pp-pop-pos">
          <Popover.Popup className="pp-pop" finalFocus={() => !isToOffer.current}>
            <Popover.Arrow className="pp-pop-arrow" />
            <Popover.Title className="pp-pop-title">Needs a free account</Popover.Title>
            <Popover.Close className="pp-pill pp-pill-mint pp-pill-sm" onClick={() => {
                isToOffer.current = true;
                onKeepFree();
              }}
            >
              Keep this plan free <span aria-hidden="true" className="pp-arrow">→</span>
            </Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function TaskItem({ task, onKeepFree }: { task: Task; onKeepFree: () => void }) {
  if (task.type !== "read") return <GatedTask task={task} onKeepFree={onKeepFree} />;
  const Icon = TASK_ICON.read;
  // The guide is free: a Read opens now.
  return (
    <Link href={task.href ?? "#"} prefetch={false} className="pp-task pp-task-read">
      <Icon />
      <span className="pp-task-text">
        <span className="pp-read-label">Read:</span> {task.topic}
      </span>
    </Link>
  );
}

/** How the saved plan (22) draws a task: with its own address and a tick. */
type RenderTask = (date: string, index: number) => ReactNode;
type DayCardProps = { day: PlanDay; index: number; examName: string; onKeepFree?: () => void; renderTask?: RenderTask };

function DayCard({ day, index, examName, onKeepFree = () => {}, renderTask }: DayCardProps) {
  const state = day.isExam ? "exam" : day.rest ? "rest" : "study";
  return (
    <li
      className="pp-day"
      data-state={state}
      data-today={day.isToday || undefined}
      style={{ "--pp-i": index } as React.CSSProperties}
      tabIndex={0}
      aria-label={dayLabel(day, examName)}
      // Keyboard on a phone: the focused card scrolls into the strip's view.
      onFocus={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.scrollIntoView({ inline: "nearest", block: "nearest" });
      }}
    >
      {day.isToday && <span className="pp-today">Today</span>}
      <p className="pp-day-date">{cardDate(day.date)}</p>
      {state === "study" && (
        <p className="pp-day-min">
          <LcdText text={String(day.minutes)} /> <span className="pp-day-unit">min</span>
        </p>
      )}
      {state === "rest" && (
        <p className="pp-day-rest">
          <b>Rest</b>
          <span>Recharge</span>
        </p>
      )}
      {state === "exam" && (
        <p className="pp-day-rest">
          <b>Exam</b>
          <span>{examName}</span>
        </p>
      )}
      {day.tasks.length > 0 && (
        <ul className="pp-tasks">
          {day.tasks.map((task, i) => (
            <li key={i}>
              {renderTask ? renderTask(day.date, i) : <TaskItem task={task} onKeepFree={onKeepFree} />}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Week 1 in full: an equal-height row on desktop, a snapping scroll strip on phones. */
type WeekStripProps = { days: PlanDay[]; isLastWeek: boolean; examName: string; title?: string; onKeepFree?: () => void; renderTask?: RenderTask };

export function WeekStrip({ days, isLastWeek, examName, title = "Week 1", onKeepFree, renderTask }: WeekStripProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const step = (direction: 1 | -1) => {
    const list = listRef.current;
    const card = list?.querySelector<HTMLElement>(".pp-day");
    if (!list || !card) return;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    list.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <section className="pp-week" aria-labelledby="pp-week-title">
      <h2 id="pp-week-title" className="pp-week-head">
        <span className="pp-h2">{isLastWeek ? "Until your exam" : title}</span>
        <span className="pp-week-range">{rangeLabel(days)}</span>
      </h2>
      <ul ref={listRef} className="pp-days">
        {days.map((day, index) => (
          <DayCard key={day.date} day={day} index={index} examName={examName} onKeepFree={onKeepFree} renderTask={renderTask} />
        ))}
      </ul>
      {days.length > 1 && (
        <div className="pp-strip-nav">
          <button type="button" className="pp-strip-btn" aria-label="Previous day" onClick={() => step(-1)}>
            ←
          </button>
          <button type="button" className="pp-strip-btn" aria-label="Next day" onClick={() => step(1)}>
            →
          </button>
        </div>
      )}
    </section>
  );
}
