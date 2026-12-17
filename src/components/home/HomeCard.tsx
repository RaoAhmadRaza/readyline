import type { ReactNode } from "react";

type Props = { id: string; title?: string; isCyan?: boolean; isDone?: boolean; backdrop?: ReactNode; children: ReactNode };

/**
 * One bento card. Each motion has its own element: the cell flies (scroll), the lift rises (hover) and the card tilts (pointer).
 * The fill is separate too, so the phone layout can widen it without stretching the text.
 */
export const HomeCard = ({ id, title, isCyan, isDone, backdrop, children }: Props) => (
  <div data-cell={id} data-done={isDone || undefined} className={`home-cell home-${id}`}>
    <div className="home-lift">
      <div data-tilt className="home-card">
        <div data-fill className="home-fill" data-cyan={isCyan || undefined}>
          {backdrop}
        </div>
        {title && <h3 className="home-card-title">{title}</h3>}
        {children}
      </div>
    </div>
  </div>
);
