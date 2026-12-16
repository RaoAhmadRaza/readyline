import { Cta } from "../Cta";
import { DAYS_TO_GO, EXAM_HREF, planDays } from "../demoSteps";
import { countReadout, pop, rise, typeIn } from "../motion/enter";
import { pick, type Enter } from "../motion/setup";
import { Readout } from "../Readout";

const INPUTS = [
  { label: "EXAM DATE", value: "24 Jan 2027" },
  { label: "STUDY TIME", value: "45 min weekdays · 90 min weekends" },
];
const LEGEND = [
  { type: "drill", label: "Drill" },
  { type: "reviews", label: "Reviews" },
  { type: "mock", label: "Mock" },
];

export const PlanStep = () => (
  <>
    <dl className="see-col see-col-centre see-inputs">
      {INPUTS.map(({ label, value }) => (
        <div key={label} data-row className="see-input">
          <dt>{label}</dt>
          <dd data-type>{value}</dd>
        </div>
      ))}
    </dl>
    <div className="see-col">
      <h3 data-title-mono className="see-mono-title">
        NEXT 14 DAYS
      </h3>
      <ol className="see-days">
        {planDays.map(({ name, day, isRest, hasReviews, tip }) => (
          <li key={day} data-day data-tip={tip} className="see-day">
            <span aria-hidden="true" className="see-day-name">
              {name}
              <b>{day}</b>
            </span>
            <span aria-hidden="true" className="see-day-blocks">
              {!isRest && <i data-block data-type-of="drill" />}
              {hasReviews && <i data-block data-type-of="reviews" />}
            </span>
            <span className="sr-only">{tip}</span>
          </li>
        ))}
      </ol>
      <p data-legend className="see-legend">
        {LEGEND.map(({ type, label }) => (
          <span key={type}>
            <i aria-hidden="true" data-type-of={type} /> {label}
          </span>
        ))}
      </p>
    </div>
    <div className="see-col see-col-centre see-col-text">
      <div data-note className="see-count">
        <Readout value={String(DAYS_TO_GO)} label={String(DAYS_TO_GO)} />
        <span className="see-count-label">days to go</span>
      </div>
      <p data-note className="see-lead">
        Mocks start 10 Jan.
      </p>
      <p data-note className="see-sub">
        Missed a day? The plan moves, no guilt.
      </p>
      <Cta href={`${EXAM_HREF}#calendar`} hasArrow={false}>
        Add to calendar
      </Cta>
    </div>
  </>
);

export const enterPlan: Enter = (tl, panel, direction) => {
  rise(tl, pick(panel, "[data-row]"), 0, direction);
  typeIn(tl, pick(panel, "[data-type]"), 0.2, 0.7);
  rise(tl, pick(panel, "[data-title-mono], [data-legend]"), 0.05, direction);
  tl.from(pick(panel, "[data-day]"), { opacity: 0, rotationX: -90, transformPerspective: 500, transformOrigin: "50% 0%", duration: 0.35, stagger: 0.03, ease: "power2.out" }, 0.1);
  tl.from(pick(panel, "[data-block]"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.3, stagger: 0.02, ease: "power2.out" }, 0.5);
  rise(tl, pick(panel, "[data-note]"), 0.15, direction);
  countReadout(tl, pick(panel, "[data-readout]")[0], { from: 99, to: DAYS_TO_GO, format: String, at: 0.25, duration: 0.8 });
  pop(tl, pick(panel, "[data-cta]"), 0.85);
};
