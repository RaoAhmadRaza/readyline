import type { KeyboardEvent } from "react";
import { demoSteps, LAST_STEP } from "./demoSteps";

type Props = { step: number; onSelect: (step: number, isInstant: boolean) => void };

const KEYS: Record<string, (step: number) => number> = {
  ArrowRight: (step) => (step + 1) % demoSteps.length,
  ArrowLeft: (step) => (step + LAST_STEP) % demoSteps.length,
  Home: () => 0,
  End: () => LAST_STEP,
};

export function StepTabs({ step, onSelect }: Props) {
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // Scrolling can move the step on while focus stays behind, so count from the focused tab.
    const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>("[role='tab']")];
    const next = KEYS[event.key]?.(tabs.indexOf(event.target as HTMLElement));
    if (next === undefined) return;
    event.preventDefault();
    tabs[next].focus({ preventScroll: true });
    onSelect(next, true);
  };

  return (
    <div data-tabs className="see-tabs">
      <div role="tablist" aria-label="Steps" className="see-tablist" onKeyDown={onKeyDown}>
        {demoSteps.map(({ id, number, name, shortName }, i) => (
          <div key={id} role="presentation" data-tab-item>
            <button
              type="button"
              role="tab"
              id={`see-tab-${id}`}
              aria-label={`${number} ${name}`}
              aria-controls={`see-panel-${id}`}
              aria-selected={i === step}
              tabIndex={i === step ? 0 : -1}
              className="see-tab"
              onClick={() => onSelect(i, false)}
            >
              <span>{number}</span> <span className="max-md:hidden">{name}</span>
              <span className="md:hidden">{shortName}</span>
            </button>
          </div>
        ))}
      </div>
      <span data-tab-pill aria-hidden="true" className="see-tab-pill">
        <span data-tab-fill className="see-tab-fill" />
      </span>
      <span data-progress aria-hidden="true" className="see-progress" />
      <span data-tab-dot aria-hidden="true" className="see-tab-dot">
        <span data-tab-hop />
      </span>
    </div>
  );
}
