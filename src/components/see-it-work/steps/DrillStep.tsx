"use client";

import { useRef, useState } from "react";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { ProgressRing, enterRing } from "../charts/ProgressRing";
import { drill, EXAM_HREF, SET_SIZES } from "../demoSteps";
import { countReadout, pop, rise, writeReadout } from "../motion/enter";
import { pick, type Enter } from "../motion/setup";
import { Readout } from "../Readout";

const DEFAULT_SIZE = 20;
const setText = (answered: number, size: number) => `!${answered}/${size}`;

export function DrillStep() {
  const readout = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<number>(DEFAULT_SIZE);
  const { contextSafe } = useGSAP();

  const chooseSize = (next: number) => {
    setSize(next);
    const lcd = readout.current!.querySelector("[data-readout]")!;
    if (prefersReducedMotion()) {
      writeReadout(lcd, setText(drill.answered, next));
      return;
    }
    contextSafe(() => countReadout(gsap.timeline(), lcd, { to: drill.answered, format: (n) => setText(n, next), at: 0, duration: 0.5 }))();
  };

  return (
    <>
      <div className="see-col see-col-centre">
        <fieldset data-size className="see-sizes">
          <legend className="see-mono-title">SET SIZE</legend>
          <div className="see-segments">
            <span aria-hidden="true" className="see-thumb-slot" style={{ translate: `${SET_SIZES.findIndex((option) => option === size) * 100}%` }}>
              <span data-thumb className="see-thumb" />
            </span>
            {SET_SIZES.map((option) => (
              <label key={option}>
                <input type="radio" name="see-set-size" value={option} autoComplete="off" checked={option === size} onChange={() => chooseSize(option)} className="sr-only" />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <div ref={readout} data-note className="see-stack">
          <Readout value={setText(drill.answered, DEFAULT_SIZE)} label={`${drill.answered} answered`} />
          <p className="see-note">in this set</p>
        </div>
      </div>
      <div className="see-col see-col-centre">
        <h3 data-question className="see-question">
          {drill.question}
        </h3>
        <ul className="see-options">
          {drill.options.map((option) => {
            const isCorrect = option === drill.answer;
            return (
              <li key={option} data-option data-correct={isCorrect || undefined} className="see-option">
                {isCorrect && <span data-fill aria-hidden="true" className="see-option-fill" />}
                <span aria-hidden="true" className="see-radio" />
                <code>{option}</code>
                {isCorrect && (
                  <span data-verdict className="see-correct">
                    Correct
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                      <path data-check d="m5 12.5 4.500 4.500L19 7.500" />
                    </svg>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="see-col see-col-centre see-col-text">
        <ProgressRing value={drill.correct} total={drill.answered} />
        <p data-note className="see-note">
          correct so far
        </p>
        <a data-link href={`${EXAM_HREF}/guide/application-development#controllers-and-routes`} className="see-link-card">
          <span>Missed one?</span> Read: Controllers and routes <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  );
}

export const enterDrill: Enter = (tl, panel, direction) => {
  const size = panel.querySelector<HTMLInputElement>("input:checked")!.value;
  rise(tl, pick(panel, "[data-size], [data-note], [data-question]"), 0, direction, { stagger: 0.06 });
  tl.from(pick(panel, "[data-thumb]"), { xPercent: size === "10" ? 100 : -100, duration: 0.5, ease: EASE.out }, 0.2);
  countReadout(tl, pick(panel, "[data-readout]")[0], { to: drill.answered, format: (n) => setText(n, Number(size)), at: 0.2 });
  rise(tl, pick(panel, "[data-option]"), 0.15, direction);
  tl.from(pick(panel, "[data-fill]"), { scaleX: 0, duration: 0.4, ease: "power3.inOut" }, 0.6)
    .from(pick(panel, "[data-verdict]"), { opacity: 0, duration: 0.2 }, 0.85)
    .from(pick(panel, "[data-check]"), { drawSVG: "0%", duration: 0.3, ease: "power2.out" }, 0.95);
  enterRing(tl, panel, 0.15);
  pop(tl, pick(panel, "[data-link]"), 0.75, { scale: 1, x: 20 });
};
