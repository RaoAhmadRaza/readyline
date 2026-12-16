import type { ReactNode } from "react";

type Props = { href: string; tone?: "navy"; isBreathing?: boolean; hasArrow?: boolean; children: ReactNode };

/** One wrapper each for the entrance, the pointer pull and the idle loop. */
export const Cta = ({ href, tone, isBreathing, hasArrow = true, children }: Props) => (
  <div data-cta className="see-cta-slot">
    <div data-magnetic>
      <div className={isBreathing ? "see-breathe" : undefined}>
        <a href={href} data-tone={tone} className="pill see-cta">
          <span className="relative">
            {children}
            {hasArrow && (
              <span aria-hidden="true" className="pill-arrow">
                &nbsp;→
              </span>
            )}
          </span>
        </a>
      </div>
    </div>
  </div>
);
