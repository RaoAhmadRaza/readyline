"use client";

import { useEffect, useRef, useState } from "react";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { Cta } from "../Cta";
import { BLANK, clockText, CURRENT_QUESTION, EXAM_HREF, FLAGGED, MOCK_QUESTIONS, nextIn, SECONDS_LEFT, stateOf } from "../demoSteps";
import { pop, rise, writeReadout } from "../motion/enter";
import { COLOR, pick, type Enter } from "../motion/setup";
import { Readout } from "../Readout";
import type { StepProps } from ".";

const QUESTIONS = Array.from({ length: MOCK_QUESTIONS }, (_, i) => i + 1);
const FACTS = ["60 questions", "105 minutes", "no hints", "clock never pauses"];
const GRID_LABEL = `Question grid: ${MOCK_QUESTIONS - BLANK.length} answered, ${FLAGGED.length} of them flagged, ${BLANK.length} blank`;

/** Counts down once a second while the step is open and on screen. */
function useCountdown(isActive: boolean) {
  const timer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isActive || prefersReducedMotion()) return;
    const readout = timer.current!.querySelector("[data-readout]")!;
    let seconds = SECONDS_LEFT;
    writeReadout(readout, clockText(seconds));
    const tick = window.setInterval(() => {
      if (!readout.closest("[data-live]")) return;
      seconds = Math.max(0, seconds - 1);
      writeReadout(readout, clockText(seconds));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [isActive]);
  return timer;
}

export function MockStep({ isActive }: StepProps) {
  const timer = useCountdown(isActive);
  const [current, setCurrent] = useState(CURRENT_QUESTION);

  return (
    <>
      <div className="see-col see-col-centre">
        <div ref={timer} data-timer className="see-timer">
          <Readout value={clockText(SECONDS_LEFT)} label="1 hour 12 minutes left" className="see-timer-lcd" />
        </div>
        <ul className="see-facts">
          {FACTS.map((fact) => (
            <li key={fact} data-fact>
              {fact}
            </li>
          ))}
        </ul>
      </div>
      <div className="see-col see-col-centre">
        <div role="img" aria-label={GRID_LABEL} className="see-grid">
          {QUESTIONS.map((question) => (
            <span
              key={question}
              data-square={stateOf(question)}
              data-current={question === current || undefined}
              data-tip={`Q${question} · ${stateOf(question)}${question === current ? " · current" : ""}`}
            >
              {question}
            </span>
          ))}
        </div>
      </div>
      <div className="see-col see-col-centre see-col-text">
        <p data-warning className="see-warning">
          {BLANK.length} blank · {FLAGGED.length} flagged
        </p>
        <div className="see-jumps">
          <button type="button" data-jump onClick={() => setCurrent(nextIn(BLANK, current))}>
            Go to blank
          </button>
          <button type="button" data-jump onClick={() => setCurrent(nextIn(FLAGGED, current))}>
            Go to flagged
          </button>
        </div>
        <Cta href={`${EXAM_HREF}#mock`} tone="navy" hasArrow={false}>
          Submit
        </Cta>
      </div>
    </>
  );
}

export const enterMock: Enter = (tl, panel, direction) => {
  const squares = pick(panel, "[data-square]");
  const flagged = pick(panel, "[data-square='flagged']");
  const ring = pick(panel, "[data-current]");
  pop(tl, pick(panel, "[data-timer]"), 0);
  rise(tl, pick(panel, "[data-fact]"), 0.15, direction);
  tl.from(squares, { opacity: 0, scale: 0.4, duration: 0.25, stagger: 0.008, ease: EASE.soft }, 0.05)
    .from(flagged, { backgroundColor: COLOR.navy, color: "#ffffff", duration: 0.2, stagger: 0.05, ease: "none" }, 0.7)
    .from(flagged, { rotationY: 180, duration: 0.35, stagger: 0.05, ease: "power2.out" }, 0.7)
    .from(ring, { boxShadow: "0 0 0 0px #d6ff3d", duration: 0.3, ease: EASE.pop }, 1.05);
  rise(tl, pick(panel, "[data-warning], [data-jump]"), 0.25, direction);
  tl.fromTo(pick(panel, "[data-warning]"), { x: 0 }, { keyframes: { x: [0, 5, -5, 5, -5, 0] }, duration: 0.4, ease: "none", immediateRender: false }, 0.95);
  pop(tl, pick(panel, "[data-cta]"), 0.7);
};
