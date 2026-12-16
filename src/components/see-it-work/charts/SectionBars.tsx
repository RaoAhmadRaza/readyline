import type { CSSProperties, ReactNode } from "react";
import { percentOf, SECTION_MINIMUM, sections } from "../demoSteps";
import { drive } from "../motion/enter";
import { COLOR, pick } from "../motion/setup";

/** The Setup bar rises almost to the marker before it falls back to its real value. */
const SETUP_PEAK = 59.4;
const BAR_SECONDS = 0.55;

const countsTip = (id: string, correct: number, total: number) =>
  `${correct} of ${total} correct${id === "setup" && percentOf(correct, total) < SECTION_MINIMUM ? " · needs 9" : ""}`;

type Props = {
  /** Right answers in Setup, which the "What if?" handle can change. */
  setupCorrect: number;
  setupRow: React.Ref<HTMLLIElement>;
  /** Sits inside the Setup track. */
  setupControl: ReactNode;
};

export const SectionBars = ({ setupCorrect, setupRow, setupControl }: Props) => {
  const rows = sections.map((section) => {
    const isSetup = section.id === "setup";
    const correct = isSetup ? setupCorrect : section.correct;
    // GSAP moves the bars and writes the percentages, so what React renders for those stays at the sample value.
    return { ...section, isSetup, correct, percent: percentOf(correct, section.total), initial: percentOf(section.correct, section.total) };
  });

  return (
    <div className="see-bars">
      <div data-marker aria-hidden="true" className="see-marker">
        <span>{SECTION_MINIMUM}%</span>
      </div>
      <ul>
        {rows.map(({ id, name, isSetup, correct, total, percent, initial }) => (
          <li
            key={id}
            ref={isSetup ? setupRow : undefined}
            data-bar={id}
            data-low={percent < SECTION_MINIMUM || undefined}
            data-tip={countsTip(id, correct, total)}
            className="see-bar"
            style={{ "--p": initial } as CSSProperties}
          >
            <span data-bar-name className="see-bar-name">
              {name}
            </span>
            <span className="see-track">
              <span data-bar-track className="see-track-base" role={isSetup ? undefined : "img"} aria-label={isSetup ? undefined : `${name} ${percent} percent`} />
              <span data-bar-fill aria-hidden="true" className="see-bar-fill" />
              {isSetup && setupControl}
            </span>
            <span data-percent className="see-percent">{`${initial}%`}</span>
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <caption>{`Right answers by section over both mocks. Every section needs ${SECTION_MINIMUM} percent.`}</caption>
        <tbody>
          {rows.map(({ id, name, correct, total, percent }) => (
            <tr key={id}>
              <th scope="row">{name}</th>
              <td>{`${correct} of ${total}`}</td>
              <td>{`${percent}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export function enterSectionBars(tl: gsap.core.Timeline, panel: HTMLElement, at: number) {
  tl.from(pick(panel, "[data-marker]"), { clipPath: "inset(0% -40px 100% -40px)", duration: 0.35, ease: "power2.inOut" }, at);
  pick(panel, "[data-bar]").forEach((row, i) => {
    const start = at + 0.15 + i * 0.1;
    const value = Number(row.style.getPropertyValue("--p"));
    const percent = row.querySelector("[data-percent]")!;
    const write = (progress: number) => (percent.textContent = `${Math.round(value * progress)}%`);
    tl.from(row.querySelectorAll("[data-bar-name], [data-bar-track], [data-percent]"), { opacity: 0, duration: 0.3 }, start - 0.1);
    drive(tl, write, start, BAR_SECONDS, "power3.out");
    if (row.dataset.bar !== "setup") {
      tl.fromTo(row, { "--grow": 0 }, { "--grow": 1, duration: BAR_SECONDS, ease: "power3.out" }, start);
      return;
    }
    const fill = row.querySelector("[data-bar-fill]");
    const settleAt = start + BAR_SECONDS - 0.1;
    tl.fromTo(row, { "--grow": 0 }, { "--grow": SETUP_PEAK / value, duration: BAR_SECONDS - 0.1, ease: "power3.out" }, start)
      .to(row, { "--grow": 1, duration: 0.22, ease: "power2.inOut" }, settleAt)
      .fromTo(fill, { backgroundColor: COLOR.chartreuse }, { backgroundColor: COLOR.tangerine, duration: 0.22, ease: "none" }, settleAt)
      .from(percent, { color: COLOR.navy, duration: 0.22, ease: "none" }, settleAt);
  });
}
