"use client";

import "./home.css";
import "./cards.css";
import "./responsive.css";
import { useRef, useState } from "react";
import { announce, attemptedWith, doneCount, homeDemo, toggleTask, type Task } from "@/data/homeDemo";
import { useIsLive } from "@/lib/useIsLive";
import { CloudShape } from "../hero/Clouds";
import { UnderlineScribble } from "../hero/CloudScribble";
import { Grain } from "../hero/Grain";
import { monoBold } from "../reading/font";
import { AttemptedCard } from "./AttemptedCard";
import { ReadyDotsCard } from "./ReadyDotsCard";
import { TodayCard } from "./TodayCard";
import { useHomeMotion } from "./useHomeMotion";
import { WeakCard } from "./WeakCard";
import { WeekCard } from "./WeekCard";

const CLOUDS = [
  { left: "85.7%", top: "2.700%", width: "11.1%" },
  { left: "0.3%", top: "20%", width: "6.8%" },
  { left: "40.4%", top: "90%", width: "10.6%" },
];

const CARD_ORDER = ["today", "ready", "weak", "attempted", "week"];

export function HomeBentoSection() {
  const root = useRef<HTMLElement>(null);
  const isLive = useIsLive(root);
  const [tasks, setTasks] = useState(homeDemo.tasks);
  const [isAsking, setIsAsking] = useState(false);
  const [notice, setNotice] = useState("");
  useHomeMotion(root);

  const isAllDone = doneCount(tasks) === tasks.length;
  const isPractised = tasks.some((task) => task.id === "setup" && task.done);

  const toggle = (id: Task["id"]) => {
    const next = toggleTask(tasks, id);
    setTasks(next);
    setIsAsking(false);
    setNotice(announce(next, id));
  };
  const reset = () => {
    setTasks(homeDemo.tasks);
    setIsAsking(false);
    setNotice(`Demo reset. ${homeDemo.attempted} questions attempted.`);
    root.current?.querySelector("input")?.focus({ preventScroll: true }); // the reset button is about to go
  };

  return (
    <section ref={root} id="home-screen" aria-labelledby="home-title" data-live={isLive || undefined} className={`home ${monoBold.variable}`}>
      <div data-stage className="home-stage">
        <div aria-hidden="true" className="home-sky">
          {CLOUDS.map((cloud) => (
            <CloudShape key={cloud.left} {...cloud} />
          ))}
        </div>
        <div data-heading className="home-heading">
          <p data-eyebrow className="home-eyebrow">
            YOUR HOME SCREEN
          </p>
          <h2 id="home-title" aria-label="Every day starts with three answers." className="home-title">
            <span aria-hidden="true">
              <span data-split>Every day</span> <span data-split>starts with</span>{" "}
              <span className="home-three">
                <span data-split>three</span>
                <UnderlineScribble className="home-underline" />
              </span>{" "}
              <span data-split>answers.</span>
            </span>
          </h2>
        </div>
        <div data-bento className="home-bento">
          <div aria-hidden="true" data-phone className="home-phone">
            <svg>
              <rect width="100%" height="100%" />
            </svg>
            <i className="home-notch" />
            {CARD_ORDER.map((id) => (
              <i key={id} data-slot={id} className="home-phone-slot" />
            ))}
          </div>
          <TodayCard tasks={tasks} onToggle={toggle} />
          <ReadyDotsCard />
          <WeakCard isPractised={isPractised} isAsking={isAsking} onAsk={setIsAsking} onPractise={() => toggle("setup")} />
          <AttemptedCard attempted={attemptedWith(tasks)} />
          <WeekCard isAllDone={isAllDone} />
        </div>
        <button type="button" className="home-reset" data-shown={tasks !== homeDemo.tasks || undefined} onClick={reset}>
          Reset demo ↺
        </button>
        <Grain />
      </div>
      <p role="status" className="sr-only">
        {notice}
      </p>
    </section>
  );
}
