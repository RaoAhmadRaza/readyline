"use client";

import "./final.css";
import "./cta.css";
import "./responsive.css";
import { useRef, type SyntheticEvent } from "react";
import { useSelectedExam } from "@/lib/examStore";
import { useIsLive } from "@/lib/useIsLive";
import { Grain } from "../hero/Grain";
import { monoBold } from "../reading/font";
import { Sky } from "../sky/Sky";
import { CtaRow } from "./CtaRow";
import { FinalSwitchStage } from "./FinalSwitchStage";
import { useFinalMotion } from "./useFinalMotion";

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
      <Sky tone="lit" />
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
