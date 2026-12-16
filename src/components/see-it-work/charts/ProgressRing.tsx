import { drive, pop } from "../motion/enter";
import { pick } from "../motion/setup";

type Props = { value: number; total: number };

const RADIUS = 76;

export const ProgressRing = ({ value, total }: Props) => (
  <div data-ring data-value={value} data-total={total} role="img" aria-label={`${value} of ${total} correct`} className="see-ring">
    <svg aria-hidden="true" viewBox="0 0 180 180" fill="none" strokeWidth="20">
      <circle cx="90" cy="90" r={RADIUS} className="see-ring-track" />
      {/* An open arc, not a dashed circle, so it can be drawn and keeps round ends. */}
      <path data-arc d={arcPath(value / total)} stroke="var(--color-chartreuse)" strokeLinecap="round" />
    </svg>
    <span data-ring-text aria-hidden="true">{`${value}/${total}`}</span>
  </div>
);

function arcPath(share: number) {
  const angle = share * Math.PI * 2 - Math.PI / 2;
  const x = (90 + RADIUS * Math.cos(angle)).toFixed(2);
  const y = (90 + RADIUS * Math.sin(angle)).toFixed(2);
  return `M90 ${90 - RADIUS}A${RADIUS} ${RADIUS} 0 ${share > 0.5 ? 1 : 0} 1 ${x} ${y}`;
}

export function enterRing(tl: gsap.core.Timeline, panel: HTMLElement, at: number) {
  const ring = panel.querySelector<HTMLElement>("[data-ring]")!;
  const text = ring.querySelector("[data-ring-text]")!;
  const { value, total } = ring.dataset;
  pop(tl, ring, at);
  tl.from(pick(ring, "[data-arc]"), { drawSVG: "0%", duration: 0.8, ease: "power3.inOut" }, at + 0.1);
  drive(tl, (progress) => (text.textContent = `${Math.round(Number(value) * progress)}/${total}`), at + 0.1, 0.8);
}
