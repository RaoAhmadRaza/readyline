import { EASE, gsap } from "@/lib/motion";
import { MOCK_QUESTIONS, mocks, PASS_MARK, READY_LINE } from "../demoSteps";
import { pick } from "../motion/setup";

const AXIS_X = 46;
const LINE_END = 254;
const TOP = 12;
const PX_PER_POINT = 8;
const TICKS = [30, 35, 40, 45, 50, 55, 60];
const POINT_X = [106, 202];

const yOf = (score: number) => TOP + (MOCK_QUESTIONS - score) * PX_PER_POINT;
const BOTTOM = yOf(TICKS[0]);

const LINES = [
  { id: "ready", label: "Ready", score: READY_LINE, tip: `Two mocks in a row at ${READY_LINE}+ (rule 1)` },
  { id: "pass", label: "Pass", score: PASS_MARK, tip: `Official pass mark: ${PASS_MARK} of ${MOCK_QUESTIONS}` },
];

/** 1 unit is 1px on the 1440 design. Wider invisible shapes catch the pointer. */
export const ScoreChart = () => (
  <figure className="see-chart">
    <svg aria-hidden="true" viewBox="0 0 352 284">
      <path data-axis d={`M${AXIS_X} ${TOP - 6}V${BOTTOM}H${LINE_END}`} className="see-axis" />
      {TICKS.map((tick) => (
        <g key={tick} data-scale>
          <path d={`M${AXIS_X - 6} ${yOf(tick)}h6`} className="see-axis" />
          <text x={AXIS_X - 12} y={yOf(tick)} dy="0.35em" textAnchor="end" className="see-chart-mono">
            {tick}
          </text>
        </g>
      ))}
      {mocks.map(({ label }, i) => (
        <g key={label} data-scale>
          <path d={`M${POINT_X[i]} ${BOTTOM}v6`} className="see-axis" />
          <text x={POINT_X[i]} y={BOTTOM + 24} textAnchor="middle" className="see-chart-mono">
            {label}
          </text>
        </g>
      ))}

      {LINES.map(({ id, label, score, tip }) => (
        <g key={id} data-tip={tip}>
          <line data-line={id} x1={AXIS_X + 1} x2={LINE_END} y1={yOf(score)} y2={yOf(score)} className={`see-line-${id}`} />
          <g data-tag>
            <rect x={LINE_END - 4} y={yOf(score) - 17} width="98" height="34" rx="10" className={`see-tag-${id}`} />
            <text x={LINE_END + 45} y={yOf(score)} dy="0.35em" textAnchor="middle" className="see-chart-tag">
              {label} {score}
            </text>
          </g>
          <rect x={AXIS_X} y={yOf(score) - 14} width={LINE_END - AXIS_X + 88} height="28" fill="transparent" />
        </g>
      ))}

      <line data-trend x1={POINT_X[0]} y1={yOf(mocks[0].score)} x2={POINT_X[1]} y2={yOf(mocks[1].score)} className="see-trend" />
      {mocks.map(({ label, score, date }, i) => (
        <g key={label} data-tip={`${label} · ${score}/${MOCK_QUESTIONS} · ${date}`} className="see-point">
          <circle cx={POINT_X[i]} cy={yOf(score)} r="20" fill="transparent" />
          <circle data-point cx={POINT_X[i]} cy={yOf(score)} r="7.500" />
        </g>
      ))}
    </svg>
    <table className="sr-only">
      <caption>{`Mock scores out of ${MOCK_QUESTIONS}. The ready line is ${READY_LINE} and the official pass mark is ${PASS_MARK}.`}</caption>
      <tbody>
        {mocks.map(({ label, score, date }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{score}</td>
            <td>{date}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </figure>
);

export function enterScoreChart(tl: gsap.core.Timeline, panel: HTMLElement, at: number) {
  const points = pick<SVGElement>(panel, "[data-point]");
  const showPoint = (i: number, when: number) =>
    tl.from(points[i], { scale: 0, transformOrigin: "50% 50%", duration: 0.3, ease: EASE.pop }, when);

  tl.from(pick(panel, "[data-axis]"), { drawSVG: "0%", duration: 0.4, ease: "power2.inOut" }, at)
    .from(pick(panel, "[data-scale]"), { opacity: 0, duration: 0.2, stagger: 0.02 }, at + 0.1)
    .from(pick(panel, "[data-line='ready']"), { drawSVG: "0%", duration: 0.4, ease: "power2.inOut" }, at + 0.2)
    // Dashes rule out drawSVG here, so the line simply grows.
    .from(pick(panel, "[data-line='pass']"), { attr: { x2: AXIS_X + 1 }, duration: 0.4, ease: "power2.inOut" }, at + 0.25)
    .from(pick(panel, "[data-tag]"), { opacity: 0, x: 24, duration: 0.35, ease: EASE.soft, stagger: 0.06 }, at + 0.45);
  showPoint(0, at + 0.5);
  tl.from(pick(panel, "[data-trend]"), { drawSVG: "0%", duration: 0.25, ease: "power2.inOut" }, at + 0.62);
  showPoint(1, at + 0.8);
}
