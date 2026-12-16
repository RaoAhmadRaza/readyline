"use client";

import { useRef } from "react";
import { exams, type Exam } from "@/data/exams";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

type Props = { selected: Exam; onSelect: (exam: Exam) => void };

/** Native radios give arrow keys, Space and screen-reader state for free. */
export function ExamPicker({ selected, onSelect }: Props) {
  const soon = useRef<HTMLButtonElement>(null);
  const { contextSafe } = useGSAP();

  const shake = () => {
    if (prefersReducedMotion()) return;
    contextSafe(() => {
      gsap.to(soon.current, { keyframes: { x: [0, 6, -6, 6, -6, 6, -6, 0] }, duration: 0.4, ease: "none", overwrite: true });
    })();
  };

  return (
    <div data-group="picker" className="w-full">
      <p id="picker-label" data-label data-intro data-early className="hero-label">
        What are you preparing for?
      </p>
      <div className="picker">
        <div role="radiogroup" aria-labelledby="picker-label" className="contents">
          {exams.map((exam) => (
            <div key={exam.slug} data-tile data-intro data-early className="picker-slot">
              <label className="tile">
                <input
                  type="radio"
                  name="exam"
                  autoComplete="off"
                  className="sr-only"
                  checked={exam.slug === selected.slug}
                  onChange={() => onSelect(exam)}
                />
                <span className="tile-meta">{exam.cloud}</span>
                <span className="tile-name">
                  {exam.nameLines[0]} <br />
                  {exam.nameLines[1]}
                </span>
                <span className="tile-meta">{exam.meta}</span>
                <svg aria-hidden="true" className="tile-ring">
                  <rect pathLength="1" />
                </svg>
                <span aria-hidden="true" className="tile-badge">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3.4" />
                  </svg>
                </span>
              </label>
            </div>
          ))}
        </div>
        <div data-tile data-intro data-early className="picker-slot">
          <button
            ref={soon}
            type="button"
            aria-disabled="true"
            aria-describedby="soon-tip"
            onClick={shake}
            className="tile-soon"
          >
            More exams soon
          </button>
          <span id="soon-tip" role="tooltip" className="tile-tip">
            Next exams after launch
          </span>
        </div>
      </div>
    </div>
  );
}
