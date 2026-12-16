"use client";

import { enterScoreChart, ScoreChart } from "../charts/ScoreChart";
import { enterSectionBars, SectionBars } from "../charts/SectionBars";
import { Cta } from "../Cta";
import { EXAM_HREF, MOCK_QUESTIONS, mocks, SECTION_MINIMUM, setupPercent } from "../demoSteps";
import { countReadout, flicker, pop, rise, typeIn } from "../motion/enter";
import { pick, type Enter } from "../motion/setup";
import { Readout } from "../Readout";
import { VerdictBadge } from "../VerdictBadge";
import { useWhatIf, WhatIfSetup } from "../WhatIfSetup";
import type { StepProps } from ".";

const SCORE = mocks[1].score;

export function VerdictStep({ isActive }: StepProps) {
  const { badge, correct, isReady, notice, row, settle } = useWhatIf(isActive);

  return (
    <>
      <div className="see-col see-col-score">
        <Readout value={`${SCORE}/${MOCK_QUESTIONS}`} label={`${SCORE} of ${MOCK_QUESTIONS}`} />
        <ScoreChart />
      </div>
      <div className="see-col see-col-bars">
        <h3 data-title-mono className="see-mono-title">
          SECTIONS · BOTH MOCKS
        </h3>
        <SectionBars setupCorrect={correct} setupRow={row} setupControl={<WhatIfSetup correct={correct} onSettle={settle} />} />
      </div>
      <div className="see-col see-col-centre see-col-text">
        <VerdictBadge ref={badge} isReady={isReady} setupPercent={setupPercent(correct)} />
        <div className="see-stack">
          <p data-rule className="see-lead see-rule">
            {isReady ? "All four rules met." : `Rule 3: Setup is under ${SECTION_MINIMUM}%`}
          </p>
          <p data-sub className="see-sub">
            {isReady ? "This is a demo. Real readiness takes real mocks." : "Everything else is on track."}
          </p>
        </div>
        <Cta href={isReady ? `${EXAM_HREF}#booking` : `${EXAM_HREF}#drill?section=setup`} isBreathing>
          {isReady ? "See how booking works" : "Do 20 Setup questions"}
        </Cta>
        <p role="status" className="sr-only">
          {notice}
        </p>
      </div>
    </>
  );
}

export const enterVerdict: Enter = (tl, panel, direction) => {
  const readout = pick(panel, "[data-readout]")[0];
  pop(tl, readout, 0, { scale: 0.94 });
  flicker(tl, [readout], 0.05);
  countReadout(tl, readout, { to: SCORE, format: (n) => `${String(n).padStart(2, "0")}/${MOCK_QUESTIONS}`, at: 0.2 });
  enterScoreChart(tl, panel, 0.1);
  rise(tl, pick(panel, "[data-title-mono]"), 0.05, direction);
  enterSectionBars(tl, panel, 0.1);

  tl.from(pick(panel, "[data-stamp]"), { opacity: 0, scale: 1.6, rotation: -8, duration: 0.35, ease: "back.out(2.5)" }, 0.6)
    .fromTo(panel.parentElement, { x: 0, y: 0 }, { keyframes: { x: [0, 2, -2, 1, 0], y: [0, 2, -1, 1, 0] }, duration: 0.2, ease: "none", immediateRender: false }, 0.72);
  typeIn(tl, pick(panel, "[data-rule]"), 0.8, 0.35);
  tl.from(pick(panel, "[data-sub]"), { opacity: 0, duration: 0.3 }, 1.05);
  pop(tl, pick(panel, "[data-cta]"), 1);
  pop(tl, pick(panel, "[data-handle-slot]"), 1, { scale: 0 });
  pop(tl, pick(panel, "[data-hint]"), 1.1);
  tl.fromTo(pick(panel, "[data-hint]"), { x: 0 }, { keyframes: { x: [0, 8, -3, 6, 0] }, duration: 0.6, ease: "sine.inOut", immediateRender: false }, 1.6);
};
