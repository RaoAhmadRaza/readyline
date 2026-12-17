"use client";

import { useRef, type CSSProperties } from "react";
import { doneCount, type Task } from "@/data/homeDemo";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { burst } from "../see-it-work/motion/enter";
import { Sparks } from "../see-it-work/Sparks";
import { HomeCard } from "./HomeCard";
import { NoGuiltSticker } from "./NoGuiltSticker";

type Props = { tasks: Task[]; onToggle: (id: Task["id"]) => void };

export function TodayCard({ tasks, onToggle }: Props) {
  const start = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const labelWidth = useRef(0);
  const done = doneCount(tasks);
  const isAllDone = done === tasks.length;

  // The label stretches from its old width to its new one. Measured in ems, so a resize in between does not matter.
  useGSAP(
    () => {
      const width = label.current!.offsetWidth / Number.parseFloat(getComputedStyle(label.current!).fontSize);
      const before = labelWidth.current;
      labelWidth.current = width;
      if (!before || before === width || prefersReducedMotion()) return;
      gsap.from(label.current, { scaleX: before / width, opacity: 0, duration: 0.5, ease: EASE.pop, clearProps: "transform,opacity" });
      if (isAllDone) burst(start.current!);
    },
    { dependencies: [isAllDone] },
  );

  const doNext = () => {
    const next = tasks.find((task) => !task.done);
    if (next) onToggle(next.id);
  };

  return (
    <HomeCard
      id="today"
      title="What do I do today?"
      isDone={isAllDone}
      backdrop={<i className="home-progress" style={{ "--done": done / tasks.length } as CSSProperties} />}
    >
      <ul className="home-tasks">
        {tasks.map((task, i) => (
          <li key={task.id} style={{ "--i": i } as CSSProperties}>
            <label className="home-task">
              <span className="home-box">
                <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
                <svg viewBox="0 0 52 52" aria-hidden="true">
                  <path pathLength="1" d="M14 27 23 36 39 17" />
                </svg>
              </span>
              <span className="home-task-label">
                <span>{task.label}</span>
                <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M1 6C14 3 27 4 41 5.500S70 7 99 3.500" />
                </svg>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div ref={start} className="home-start">
        <Sparks count={8} radiusX={232} radiusY={54} length={34} />
        <div data-magnetic="10">
          <button type="button" className="pill home-start-button" aria-disabled={isAllDone} onClick={doNext}>
            <span ref={label} className="home-start-label">
              {isAllDone ? "Done for today ✓" : "Start today’s plan"}
              {!isAllDone && (
                <span aria-hidden="true" className="home-start-arrow">
                  →
                </span>
              )}
            </span>
          </button>
        </div>
        <p className="home-tomorrow" aria-hidden={!isAllDone}>
          See you tomorrow.
        </p>
      </div>
      <NoGuiltSticker />
    </HomeCard>
  );
}
