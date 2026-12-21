import Link from "next/link";
import { useRef } from "react";
import { prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formula, lcdText, lossInWords, rankSections, type RankMode } from "./explained.data";
import { ArrowIcon } from "./icons";
import { reorderRows } from "./motion/ranking";
import { PhoneShell } from "./PhoneShell";

const BUTTON_LABELS: Record<RankMode, string> = {
  points: `Start with ${rankSections("points")[0].shortName}`,
  percent: `Start with ${rankSections("percent")[0].shortName}`,
};

export function PointsPhone({ mode }: { mode: RankMode }) {
  const scope = useRef<HTMLDivElement>(null);
  const shown = useRef(mode);
  const ranked = rankSections(mode);

  useGSAP(
    () => {
      if (shown.current === mode) return;
      const before = rankSections(shown.current).map(({ id }) => id);
      shown.current = mode;
      if (!prefersReducedMotion()) reorderRows(scope.current!, before);
    },
    { dependencies: [mode], scope },
  );

  return (
    <div ref={scope}>
      <PhoneShell name="points">
        <div className="explained-result">
          <p className="explained-result-title">
            You got <span data-count>6</span> of 10
          </p>
          <div className="relative">
            <span data-dot aria-hidden="true" className="explained-dot" />
            <ol role="list" className="explained-ranking">
              {ranked.map((section) => (
                <li key={section.id} data-row={section.id} className="explained-rank-row">
                  <button type="button" aria-describedby={`formula-${section.id}`} className="explained-rank-button">
                    <span className="sr-only">{`${section.name}: ${lossInWords(section, mode)}`}</span>
                    <span aria-hidden="true" data-lcd-text={lcdText(section, mode)} className="explained-lcd">
                      <span className="explained-lcd-ghost">
                        <i>8</i>
                        <i>8</i>
                        <i>8</i>
                      </span>
                      <span data-lcd-cells className="explained-lcd-cells">
                        {[...lcdText(section, mode)].map((char, i) => (
                          <i key={i}>{char}</i>
                        ))}
                      </span>
                    </span>
                    <span aria-hidden="true" data-name className="explained-rank-name">
                      {section.name}
                    </span>
                  </button>
                  <span id={`formula-${section.id}`} role="tooltip" className="explained-formula">
                    {formula(section)}
                  </span>
                  <span data-line aria-hidden="true" className="explained-rank-line" />
                </li>
              ))}
            </ol>
          </div>
          <div data-start>
            <div data-magnetic="10">
              <Link href="/exams/b2c-commerce-developer#check" aria-label={BUTTON_LABELS[mode]} className="pill explained-start">
                <span aria-hidden="true" className="explained-roll">
                  <span className="explained-roll-strip" data-mode={mode}>
                    <span>{BUTTON_LABELS.points}</span>
                    <span>{BUTTON_LABELS.percent}</span>
                  </span>
                </span>
                <ArrowIcon className="explained-start-arrow" />
              </Link>
            </div>
          </div>
          <p className="explained-note" data-shown={mode === "percent" || undefined}>
            Percent says Setup. Points say App dev. Points win.
          </p>
        </div>
      </PhoneShell>
    </div>
  );
}
