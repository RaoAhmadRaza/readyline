import type { CSSProperties, ReactNode } from "react";
import { CloudShape, type Cloud } from "../../hero/Clouds";

type LayerProps = { depth: number; className?: string; enter?: "left" | "bottom" | "pop" | "grow"; children: ReactNode };

/** One wrapper per motion source: pointer or scroll depth outside, the entrance inside. */
export const CoverLayer = ({ depth, className = "", enter, children }: LayerProps) => (
  <div data-depth={depth} className={`shop-layer ${className}`}>
    <div data-enter={enter} className="h-full">
      {children}
    </div>
  </div>
);

type Props = { tone: "sky" | "navy" | "cyan"; clouds: Cloud[]; cloud?: string; badge?: { text: string; tone: string; tilt: number }; children: ReactNode };

/** A product poster. Purely decorative: the card repeats its words as text. Everything inside is sized by the poster's width. */
export const CoverFrame = ({ tone, clouds, cloud, badge, children }: Props) => (
  <div aria-hidden="true" data-cover data-tone={tone} className="shop-cover">
    <div data-depth="4" className="shop-cover-clouds">
      {clouds.map((shape) => (
        <CloudShape key={shape.left} {...shape} />
      ))}
    </div>
    {children}
    <div className="shop-sheen" />
    {cloud && <span className="shop-chip">{cloud}</span>}
    {badge && (
      <span data-tone={badge.tone} className="shop-badge" style={{ "--tilt": `${badge.tilt}deg` } as CSSProperties}>
        <span data-badge>{badge.text}</span>
      </span>
    )}
  </div>
);
