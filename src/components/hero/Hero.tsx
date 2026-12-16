"use client";

import "./hero.css";
import "./fan.css";
import "./responsive.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { exams, type Exam } from "@/data/exams";
import { Clouds } from "./Clouds";
import { CtaRow } from "./CtaRow";
import { ExamPicker } from "./ExamPicker";
import { Grain } from "./Grain";
import { Headline } from "./Headline";
import { Nav } from "./Nav";
import { ProductFan } from "./ProductFan";
import { StatsRow } from "./StatsRow";
import { useHeroMotion } from "./useHeroMotion";

const noSubscription = () => () => {};
const readDebugFlag = () => new URLSearchParams(window.location.search).get("debug") === "switch";

/** True while the hero is on screen in a visible tab. */
function useIsLive(target: React.RefObject<HTMLElement | null>) {
  const [isLive, setIsLive] = useState(false);
  useEffect(() => {
    let isOnScreen = false;
    const update = () => setIsLive(isOnScreen && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry.isIntersecting;
        update();
      },
      { rootMargin: "-1px" }, // merely touching the screen edge is off screen
    );
    observer.observe(target.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [target]);
  return isLive;
}

export function Hero() {
  const root = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [exam, setExam] = useState<Exam>(exams[0]);
  const isLive = useIsLive(hero);
  const isDebug = useSyncExternalStore(noSubscription, readDebugFlag, () => false);
  const startHref = `/exams/${exam.slug}#q1`;

  useHeroMotion(root, { exam, isLive, isDebug });

  return (
    <div ref={root} id="top" data-pending="" className="bg-sky">
      <Nav startHref={startHref} />
      <section ref={hero} data-hero data-live={isLive || undefined} className="hero">
        <Clouds />
        <div className="hero-content">
          <Headline />
          <ExamPicker selected={exam} onSelect={setExam} />
          <CtaRow href={startHref} />
        </div>
        <ProductFan exam={exam} isLive={isLive} isDebug={isDebug} />
        <StatsRow />
        <Grain />
      </section>
    </div>
  );
}
