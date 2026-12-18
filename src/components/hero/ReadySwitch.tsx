"use client";

import Image, { type StaticImageData } from "next/image";
import { lazy, Suspense, useRef, useState, type CSSProperties, type ReactNode } from "react";
import lampNotYet from "../../../public/assets/hero/lamp-notyet.webp";
import lampReady from "../../../public/assets/hero/lamp-ready.webp";
import switchBase from "../../../public/assets/hero/switch-base.webp";
import switchLever from "../../../public/assets/hero/switch-lever.webp";
import { Lcd } from "./Lcd";
import { FAILED_RULES } from "./lcdMotion";
import { switchConfig } from "./switch.config";
import { leverClip, leverRotation, type SwitchConfig } from "./switch.logic";
import { useReadySwitch, type SwitchState } from "./useReadySwitch";

const SwitchDebug = lazy(() => import("./SwitchDebug"));
const pct = (value: number) => `${value}%`;

const leverStyle = ({ baseAspect, lever, leverPivot, leverAngle }: SwitchConfig, position: number): CSSProperties => {
  const height = (lever.width * baseAspect) / lever.aspect;
  return {
    width: pct(lever.width),
    height: pct(height),
    left: pct(leverPivot.x - (lever.width * lever.originX) / 100),
    top: pct(leverPivot.y - (height * lever.originY) / 100),
    transformOrigin: `${lever.originX}% ${lever.originY}%`,
    transform: `rotate(${leverRotation(position, leverAngle)}deg)`,
  };
};

const lampStyle = ({ x, y, size }: { x: number; y: number; size: number }): CSSProperties => ({
  left: pct(x),
  top: pct(y),
  width: pct(size),
});

const lcdStyle = ({ x, y, w, h, rotate, skewX, fontSize }: SwitchConfig["lcd"]): CSSProperties => ({
  left: pct(x - w / 2),
  top: pct(y - h / 2),
  width: pct(w),
  height: pct(h),
  fontSize: `${fontSize}cqw`,
  transform: `rotate(${rotate}deg) skewX(${skewX}deg)`,
});

const LAMP_IMAGES = { notyet: lampNotYet, ready: lampReady };

type LayerProps = { src: StaticImageData | string; sizes: string; loading?: "eager" | "lazy" };

const Layer = ({ src, sizes, loading = "eager" }: LayerProps) => (
  <Image src={src} alt="" fill loading={loading} sizes={sizes} draggable={false} />
);

/** Light spilling on the casing, the lit glass, then glare over both. The glass never scales, so it stays in its ring. */
const Lamp = ({ name, at }: { name: "notyet" | "ready"; at: { x: number; y: number; size: number } }) => (
  <span className="switch-lamp" style={lampStyle(at)}>
    <span data-lamp={name} className={`lamp lamp-${name}`}>
      <span data-near={name === "notyet" || undefined} className="absolute inset-0">
        <span data-glow className="lamp-spill" />
      </span>
      <span className="lamp-lens">
        <Layer src={LAMP_IMAGES[name]} sizes="64px" />
      </span>
      <span className="lamp-glare" />
    </span>
  </span>
);

type BodyProps = Omit<LayerProps, "src"> & { plan: SwitchConfig["plan"] };

const Body = ({ plan, ...image }: BodyProps) => {
  if (plan === "layers") return <Layer src={switchBase} {...image} />;
  return Array.from({ length: 5 }, (_, i) => (
    <span key={i} data-frame className="absolute inset-0" style={{ opacity: i === 0 ? 1 : 0 }}>
      <Layer src={`/assets/hero/switch-frame-${i}.webp`} {...image} />
    </span>
  ));
};

type FaceProps = { config: SwitchConfig; lcd: string; position: number; sizes: [body: string, lever: string]; loading?: LayerProps["loading"] };

const SwitchFace = ({ config, lcd, position, sizes, loading }: FaceProps) => {
  const { x, y } = config.leverPivot;
  return (
    <>
      <span data-shadow className="switch-shadow" />
      <Body plan={config.plan} sizes={sizes[0]} loading={loading} />
      <span className="absolute inset-0" style={{ clipPath: leverClip(config) }}>
        {/* Turns round the same pivot, so a scroll story can move the lever without touching its own rotation. */}
        <span data-lever-offset className="absolute inset-0" style={{ transformOrigin: `${x}% ${y}%` }}>
          <span data-lever className="switch-lever" style={leverStyle(config, position)}>
            {config.plan === "layers" && <Layer src={switchLever} sizes={sizes[1]} loading={loading} />}
          </span>
        </span>
      </span>
      <Lamp name="notyet" at={config.lamps.notYet} />
      <Lamp name="ready" at={config.lamps.ready} />
      <Lcd value={lcd} style={lcdStyle(config.lcd)} />
    </>
  );
};

const MINI_SIZES: FaceProps["sizes"] = ["200px", "24px"];

/** A picture of the switch at NOT YET: no button and no tooltip. Sized by its parent. */
export const MiniSwitch = ({ lcd, className = "" }: { lcd: string; className?: string }) => (
  <span aria-hidden="true" className={`switch ${className}`} style={{ aspectRatio: switchConfig.baseAspect }}>
    <SwitchFace config={switchConfig} lcd={lcd} position={0} sizes={MINI_SIZES} loading="lazy" />
  </span>
);

type Props = Pick<SwitchState, "lcd" | "message"> &
  Partial<SwitchState> & {
    /** Shown under the message in the speech bubble. */
    tip?: ReactNode;
    /** Widths of the body and the lever, for the browser's choice of image. */
    sizes?: [body: string, lever: string];
    loading?: LayerProps["loading"];
    isDebug?: boolean;
  };

const HERO_SIZES: NonNullable<Props["sizes"]> = ["(max-width: 767px) 280px, 372px", "32px"];

export function ReadySwitch({ lcd, message, position = 0, refusedLcd = FAILED_RULES, tip, sizes = HERO_SIZES, loading, isDebug = false }: Props) {
  const scope = useRef<HTMLDivElement>(null);
  const [config, setConfig] = useState(switchConfig);
  const [first] = useState({ lcd, position }); // GSAP moves the lever and writes the digits after this
  const state = { lcd, message, position, refusedLcd };
  const { announcement, attempt, closeTip, holdTip, isTipOpen, releaseTip } = useReadySwitch(scope, config, state, isDebug);

  return (
    <div ref={scope} className="switch-stage" onBlur={releaseTip} onKeyDown={(event) => event.key === "Escape" && closeTip()}>
      <div data-tilt className="relative">
        <button
          type="button"
          className="switch"
          style={{ aspectRatio: config.baseAspect }}
          aria-label={position === 1 ? "Readiness switch: ready." : "Readiness switch: not yet. Try to flip it."}
          onClick={(event) => attempt(event.detail === 0)} // detail is 0 for Enter and Space
        >
          <SwitchFace config={config} lcd={first.lcd} position={first.position} sizes={sizes} loading={loading} />
        </button>
        {isDebug && (
          <Suspense>
            <SwitchDebug config={config} onChange={setConfig} />
          </Suspense>
        )}
      </div>
      <div
        className="switch-tip"
        data-open={isTipOpen || undefined}
        onPointerEnter={holdTip}
        onPointerLeave={releaseTip}
        onFocus={holdTip}
      >
        {message}
        {tip}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
