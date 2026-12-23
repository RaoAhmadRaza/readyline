import { Cta } from "../Cta";
import { byPointsAtRisk, EXAM_HREF } from "../demoSteps";
import { countReadout, flicker, pop, rise, riseLines, scrambleReadout } from "../motion/enter";
import { pick, type Enter } from "../motion/setup";
import { Readout } from "../Readout";

const riskText = (points: number) => `-${points}`.padStart(3, "!");

export const CheckStep = () => (
  <>
    <div className="see-col see-col-centre">
      <Readout value="!6/10" label="6 of 10 correct" />
      <p data-note className="see-note">
        Early estimate after 10 questions
      </p>
    </div>
    <div className="see-col">
      <h3 data-title-mono className="see-mono-title">
        POINTS AT RISK
      </h3>
      <ol className="see-risks">
        {byPointsAtRisk.map(({ id, name, atRisk }, i) => (
          <li key={id} data-row className="see-risk">
            <Readout value={riskText(atRisk)} label={`Minus ${atRisk}`} className="see-chip-lcd" />
            <span className="see-risk-name">{name}</span>
            {i === 0 && <span data-dot aria-hidden="true" className="see-risk-dot" />}
          </li>
        ))}
      </ol>
    </div>
    <div className="see-col see-col-centre see-col-text">
      <p data-lines className="see-lead">
        Application development is costing you the most.
      </p>
      <p data-lines className="see-sub">
        Start there.
      </p>
      <Cta href={`${EXAM_HREF}/plan`}>Build my plan</Cta>
    </div>
  </>
);

export const enterCheck: Enter = (tl, panel, direction) => {
  const [score, ...chips] = pick(panel, "[data-readout]");
  pop(tl, score, 0, { scale: 0.94 });
  flicker(tl, [score], 0.05);
  countReadout(tl, score, { to: 6, format: (n) => `!${n}/10`, at: 0.2 });
  rise(tl, pick(panel, "[data-note]"), 0.2, direction);
  rise(tl, pick(panel, "[data-title-mono]"), 0.1, direction);
  rise(tl, pick(panel, "[data-row]"), 0.18, direction, { x: -14, stagger: 0.08 });
  chips.forEach((chip, i) => scrambleReadout(tl, chip, riskText(byPointsAtRisk[i].atRisk), 0.25 + i * 0.08));
  pop(tl, pick(panel, "[data-dot]"), 0.7, { scale: 0 });
  riseLines(tl, pick(panel, "[data-lines]"), 0.35, direction);
  pop(tl, pick(panel, "[data-cta]"), 0.8);
};
