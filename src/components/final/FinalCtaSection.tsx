"use client";

import "./final.css";
import "./cta.css";
import "./responsive.css";
import { useRef, type SyntheticEvent } from "react";
import { useSelectedExam } from "@/lib/examStore";
import { useIsLive } from "@/lib/useIsLive";
import { CloudShape } from "../hero/Clouds";
import { Grain } from "../hero/Grain";
import { monoBold } from "../reading/font";
import { CtaRow } from "./CtaRow";
import { FinalSwitchStage } from "./FinalSwitchStage";
import { useFinalMotion } from "./useFinalMotion";

const CLOUDS = [
  { left: "2.9%", top: "13.5%", width: "12.1%", seconds: 58 },
  { left: "6.7%", top: "61%", width: "13.2%", seconds: 66 },
  { left: "85.8%", top: "24%", width: "11.9%", seconds: 52 },
  { left: "83.5%", top: "68%", width: "11.1%", seconds: 70 },
  { left: "38%", top: "3%", width: "21%", seconds: 62, isFaint: true },
];

/** React renders the end of the story: the switch on READY. The scroll story rewinds it first, if motion is allowed. */
export function FinalCtaSection() {
  const root = useRef<HTMLElement>(null);
  const exam = useSelectedExam();
  const isLive = useIsLive(root);
  const { finishStory } = useFinalMotion(root, isLive);

  // Anyone who starts using the section gets its finished state, and scrolling back no longer rewinds it.
  const onUse = ({ target }: SyntheticEvent) => (target as Element).closest("button, a") && finishStory();

  return (
    <section ref={root} id="book" aria-labelledby="final-title" data-live={isLive || undefined} className={`final ${monoBold.variable}`} onPointerDownCapture={onUse} onFocusCapture={onUse}>
      <div aria-hidden="true" className="final-clouds">
        {CLOUDS.map(({ seconds, isFaint, ...place }) => (
          <div key={place.left} data-faint={isFaint} className="final-cloud" style={{ animationDuration: `${seconds}s` }}>
            <CloudShape {...place} />
          </div>
        ))}
      </div>
      <h2 id="final-title" aria-label="Book when it says so." className="final-title">
        <span aria-hidden="true">
          <span data-split>Book when it</span>{" "}
          <span className="final-so">
            <svg viewBox="0 0 400 34" fill="none" className="final-scribble">
              <path data-stroke d="M6 17C96 4 262 1 394 13" />
              <path data-stroke d="M44 20C150 11 268 15 362 28" />
            </svg>
            <span data-split className="relative">
              says so.
            </span>
          </span>
        </span>
      </h2>
      <FinalSwitchStage />
      <CtaRow exam={exam} />
      <Grain />
    </section>
  );
}
