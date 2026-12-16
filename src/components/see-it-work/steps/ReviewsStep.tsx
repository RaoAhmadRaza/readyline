import { Cta } from "../Cta";
import { EXAM_HREF, misses } from "../demoSteps";
import { burst, countReadout, flicker, pop, rise } from "../motion/enter";
import { COLOR, pick, type Enter } from "../motion/setup";
import { Readout } from "../Readout";
import { Sparks } from "../Sparks";

/** What the last question went through before it was cleared. */
const JOURNEY = ["Day 1", "Day 3", "Day 7"];

const Tick = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="m5 12.5 4.500 4.500L19 7.500" />
  </svg>
);

const ClearedChip = () => (
  <span data-journey className="see-due-slot">
    <span data-due="Cleared" className="see-due">
      <span data-wash aria-hidden="true" className="see-due-wash" />
      <span data-strip className="see-due-strip">
        {JOURNEY.map((day) => (
          <span key={day} aria-hidden="true">
            {day}
          </span>
        ))}
        <span>
          Cleared <Tick />
        </span>
      </span>
    </span>
    <Sparks count={8} radiusX={74} radiusY={30} length={14} />
  </span>
);

export const ReviewsStep = () => (
  <>
    <div className="see-col see-col-centre">
      <Readout value="6" label="6" className="see-panel-lcd see-panel-lcd-big" />
      <p data-note className="see-note see-note-strong">
        due today
      </p>
    </div>
    <div className="see-col">
      <h3 data-title-mono className="see-mono-title">
        MISSED QUESTIONS
      </h3>
      <ul className="see-misses">
        {misses.map(({ question, due }) => (
          <li key={question} data-row className="see-miss">
            <span className="see-miss-name">{question}</span>
            {due === "Cleared" ? (
              <ClearedChip />
            ) : (
              <span data-chip data-due={due} className="see-due">
                {due}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
    <div className="see-col see-col-centre see-col-text">
      <p data-lines className="see-lead">
        1 · 3 · 7 days.
      </p>
      <p data-lines className="see-sub">
        Right at day 7 clears it. Wrong goes back to day 1.
      </p>
      <Cta href={`${EXAM_HREF}#reviews`} hasArrow={false}>
        Start 6 reviews
      </Cta>
    </div>
  </>
);

export const enterReviews: Enter = (tl, panel, direction) => {
  const readout = pick(panel, "[data-readout]")[0];
  pop(tl, readout, 0, { scale: 0.94 });
  flicker(tl, [readout], 0.05);
  countReadout(tl, readout, { to: 6, format: String, at: 0.2, duration: 0.5 });
  rise(tl, pick(panel, "[data-note]"), 0.2, direction);
  rise(tl, pick(panel, "[data-title-mono]"), 0.05, direction);
  rise(tl, pick(panel, "[data-row]"), 0.1, direction);
  pop(tl, pick(panel, "[data-chip]"), 0.25, { stagger: 0.07 });

  // The last chip travels: Day 1, Day 3, Day 7, then cleared.
  const journey = panel.querySelector("[data-journey]")!;
  const strip = journey.querySelector("[data-strip]");
  const stops = JOURNEY.length + 1;
  tl.set(journey.querySelector("[data-wash]"), { scaleX: 0, immediateRender: true }, 0)
    .fromTo(strip, { y: 0, yPercent: 0 }, { yPercent: -100 / stops, duration: 0.18, ease: "power3.inOut" }, 0.45)
    .to(strip, { yPercent: -200 / stops, duration: 0.18, ease: "power3.inOut" }, 0.68)
    .fromTo(journey.querySelector(".see-due"), { backgroundColor: "#8ed0ff" }, { backgroundColor: COLOR.navy, duration: 0.12 }, 0.7)
    .fromTo(strip, { color: COLOR.navy }, { color: "#ffffff", duration: 0.12 }, 0.7)
    .to(strip, { yPercent: -300 / stops, duration: 0.2, ease: "power3.inOut" }, 0.92)
    .to(strip, { color: COLOR.navy, duration: 0.12 }, 0.95)
    .to(journey.querySelector("[data-wash]"), { scaleX: 1, duration: 0.22, ease: "power3.out" }, 0.92);
  tl.call(() => burst(journey), undefined, 1.05);

  rise(tl, pick(panel, "[data-lines]"), 0.35, direction);
  pop(tl, pick(panel, "[data-cta]"), 0.75);
};
