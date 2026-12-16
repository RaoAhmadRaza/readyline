import { useRef, type KeyboardEvent } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import type { RankMode } from "./explained.data";
import { ArrowIcon } from "./icons";

const MODES: { value: RankMode; label: string }[] = [
  { value: "percent", label: "Percent" },
  { value: "points", label: "Points" },
];
const thumbAt = (mode: RankMode) => MODES.findIndex(({ value }) => value === mode) * 100;

export function RankToggle({ mode, onChange }: { mode: RankMode; onChange: (mode: RankMode) => void }) {
  const scope = useRef<HTMLDivElement>(null);
  const shown = useRef(mode);

  useGSAP(
    () => {
      if (shown.current === mode) return;
      shown.current = mode;
      const isReduced = prefersReducedMotion();
      gsap.to("[data-thumb]", { "--explained-thumb": `${thumbAt(mode)}%`, duration: isReduced ? 0 : 0.4, ease: "elastic.out(1, 0.6)", overwrite: true });
    },
    { dependencies: [mode], scope },
  );

  const switchByKey = (event: KeyboardEvent) => {
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    const other = mode === "points" ? "percent" : "points";
    onChange(other);
    scope.current!.querySelector<HTMLElement>(`[data-mode=${other}]`)!.focus();
  };

  return (
    <div ref={scope} data-toggle className="explained-rank">
      <span aria-hidden="true" className="explained-rank-hint">
        Try it
        <ArrowIcon className="w-[1.2em]" />
      </span>
      <div role="radiogroup" aria-label="Rank by" className="explained-rank-track" onKeyDown={switchByKey}>
        <span data-thumb aria-hidden="true" className="explained-rank-thumb" />
        {MODES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={mode === value}
            tabIndex={mode === value ? 0 : -1}
            data-mode={value}
            className="explained-rank-option"
            onClick={() => onChange(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
