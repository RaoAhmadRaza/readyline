import type { MouseEvent } from "react";
import type { Rule } from "@/data/rules";
import { showVerdictStep } from "./showVerdictStep";

type Props = {
  rule: Rule;
  isMet: boolean;
  isOpen: boolean;
  isPlayground: boolean;
  onOpen: () => void;
  onFlip: () => void;
};

/** Every state of the badge, stacked. GSAP picks which one shows; `data-met` on the row sets the first. */
const Badge = ({ tag }: { tag?: string }) => (
  <span aria-hidden="true" className="rules-badge">
    <span data-pending-mark className="rules-mark rules-mark-pending" />
    <span data-met-mark className="rules-mark rules-mark-met">
      <svg viewBox="0 0 32 32">
        <path data-check d="M6 17.5 13 24 26 9" />
      </svg>
    </span>
    <span data-unmet-mark className="rules-unmet">
      {tag ?? (
        <svg viewBox="0 0 32 32">
          <path d="M9 9 23 23M23 9 9 23" />
        </svg>
      )}
    </span>
  </span>
);

const onTagClick = (event: MouseEvent) => {
  event.preventDefault();
  event.nativeEvent.stopPropagation(); // Lenis would scroll to the top of section 4 instead of its last step
  showVerdictStep();
};

export function RuleRow({ rule, isMet, isOpen, isPlayground, onOpen, onFlip }: Props) {
  const { id, text, met, why, detail, tag, tip } = rule;
  const spokenTag = tag?.replace("%", " percent");
  const status = isMet ? "met" : ["not met", spokenTag].filter(Boolean).join(": ");
  const ids = { head: `rules-head-${id}`, why: `rules-why-${id}`, tip: `rules-tip-${id}` };

  return (
    <li data-rule data-met={met} data-tagged={tag ? "" : undefined} data-open={isOpen || undefined} className="rules-row">
      <div data-shake className="rules-face">
        <span aria-hidden="true" className="rules-scan">
          <span data-scan>
            <span data-scan-fail />
          </span>
        </span>
        <button type="button" id={ids.head} aria-expanded={isOpen} aria-controls={ids.why} className="rules-head" onClick={onOpen}>
          <span data-dim aria-hidden="true" className="rules-number">
            0{id}
          </span>
          <span data-dim className="rules-text">
            {text}
          </span>
          <span className="sr-only">, {status}</span>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="rules-plus">
            <path d="M10 3v14M3 10h14" />
          </svg>
        </button>
        <div className="rules-badge-slot">
          {isPlayground ? (
            <button type="button" role="switch" aria-checked={isMet} aria-label={`Rule ${id} is met`} className="rules-hit" onClick={onFlip} />
          ) : (
            tip && (
              <a href="#see-it-work" aria-describedby={ids.tip} className="rules-hit" onClick={onTagClick}>
                <span className="sr-only">{spokenTag}. Try it in the demo above</span>
              </a>
            )
          )}
          <Badge tag={tag} />
          {tip && !isPlayground && (
            <span role="tooltip" id={ids.tip} className="rules-tip">
              {tip}
            </span>
          )}
        </div>
      </div>
      <div id={ids.why} role="region" aria-labelledby={ids.head} inert={!isOpen} className="rules-why">
        <div>
          <p>{why}</p>
          <p className="rules-detail">{detail}</p>
        </div>
      </div>
    </li>
  );
}
