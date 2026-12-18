import { useRef, type MouseEvent } from "react";
import { splitAnswer, type FaqItem } from "@/data/faq";

type Props = { item: FaqItem; index: number; isTapped: boolean; match?: "best" | "yes" | "no"; onTap: () => void };

/** Section 5 opens the rule named in this event. */
const RULE_TO_OPEN = 3;
const openRule = () => window.dispatchEvent(new CustomEvent("readyline:open-rule", { detail: { rule: RULE_TO_OPEN } }));

/** One wrapper each for the grid cell, the deal, the pointer tilt and the hover lift. */
export function FaqCard({ item, index, isTapped, match, onTap }: Props) {
  const link = useRef<HTMLAnchorElement>(null);
  const isTouch = useRef(false);
  const { before, key, after } = splitAnswer(item);

  // On touch the first tap only shows the hover state, even when it lands on the link, which is still invisible.
  // A click without a pointer (Enter, or the one below) has no `detail` and always goes through.
  const onClickCapture = (event: MouseEvent) => {
    if (!isTouch.current || isTapped || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    onTap();
  };
  // The link is the real control. A click anywhere else on the card presses it.
  const onClick = ({ target }: MouseEvent) => {
    if (!(target as Element).closest("a") && !window.getSelection()?.toString()) link.current!.click();
  };

  return (
    <article
      data-cell
      data-index={index}
      data-match={match}
      data-tapped={isTapped || undefined}
      className="faq-slot"
      onPointerDown={({ pointerType }) => {
        isTouch.current = pointerType === "touch";
      }}
      onClickCapture={onClickCapture}
      onClick={onClick}
    >
      <div data-deal className="faq-fill">
        <div data-tilt className="faq-fill">
          <div className="faq-card">
            <span data-badge aria-hidden="true" className="faq-badge">
              <span className="faq-badge-sides">
                <span>Q</span>
                <span>A</span>
              </span>
            </span>
            <h3 className="faq-question">{item.q}</h3>
            <p className="faq-answer">
              {before}
              <span data-key className="faq-key">
                {key}
              </span>
              {after}
            </p>
            <a ref={link} href={item.link.href} className="faq-link" onClick={item.link.href === "#rules" ? openRule : undefined}>
              <span>
                {item.link.label} <span aria-hidden="true">→</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
