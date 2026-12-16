"use client";

import "./hero.css";
import "./fan.css";
import "./responsive.css";
import { useRef, useState, useSyncExternalStore } from "react";
import { exams, type Exam } from "@/data/exams";
import { useIsLive } from "@/lib/useIsLive";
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
