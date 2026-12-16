"use client";

import Image, { type StaticImageData } from "next/image";
import { lazy, Suspense, useRef, useState, type CSSProperties } from "react";
import { exams, type Exam } from "@/data/exams";
import lampNotYet from "../../../public/assets/hero/lamp-notyet.webp";
import lampReady from "../../../public/assets/hero/lamp-ready.webp";
import switchBase from "../../../public/assets/hero/switch-base.webp";
import switchLever from "../../../public/assets/hero/switch-lever.webp";
import { Lcd } from "./Lcd";
import { switchConfig } from "./switch.config";
import { leverClip, type SwitchConfig } from "./switch.logic";
import { useReadySwitch } from "./useReadySwitch";

const SwitchDebug = lazy(() => import("./SwitchDebug"));
const pct = (value: number) => `${value}%`;

const leverStyle = ({ baseAspect, lever, leverPivot, leverAngle }: SwitchConfig): CSSProperties => {
  const height = (lever.width * baseAspect) / lever.aspect;
  return {
    width: pct(lever.width),
    height: pct(height),
    left: pct(leverPivot.x - (lever.width * lever.originX) / 100),
    top: pct(leverPivot.y - (height * lever.originY) / 100),
    transformOrigin: `${lever.originX}% ${lever.originY}%`,
    transform: `rotate(${leverAngle.notYet}deg)`,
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

const Layer = ({ src, sizes = "(max-width: 767px) 280px, 372px" }: { src: StaticImageData | string; sizes?: string }) => (
  <Image src={src} alt="" fill loading="eager" sizes={sizes} draggable={false} />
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

const Body = ({ plan }: { plan: SwitchConfig["plan"] }) => {
  if (plan === "layers") return <Layer src={switchBase} />;
  return Array.from({ length: 5 }, (_, i) => (
    <span key={i} data-frame className="absolute inset-0" style={{ opacity: i === 0 ? 1 : 0 }}>
      <Layer src={`/assets/hero/switch-frame-${i}.webp`} />
    </span>
  ));
};

export function ReadySwitch({ exam, isDebug }: { exam: Exam; isDebug: boolean }) {
  const scope = useRef<HTMLDivElement>(null);
  const [config, setConfig] = useState(switchConfig);
  const { announcement, attempt, closeTip, holdTip, isTipOpen, message, releaseTip } = useReadySwitch(scope, config, exam, isDebug);

  return (
    <div ref={scope} className="switch-stage" onBlur={releaseTip} onKeyDown={(event) => event.key === "Escape" && closeTip()}>
      <div data-tilt className="relative">
        <button
          type="button"
          className="switch"
          style={{ aspectRatio: config.baseAspect }}
          aria-label="Readiness switch: not yet. Try to flip it."
          onClick={(event) => attempt(event.detail === 0)} // detail is 0 for Enter and Space
        >
          <span data-shadow className="switch-shadow" />
          <Body plan={config.plan} />
          <span className="absolute inset-0" style={{ clipPath: leverClip(config) }}>
            <span data-lever className="switch-lever" style={leverStyle(config)}>
              {config.plan === "layers" && <Layer src={switchLever} sizes="32px" />}
            </span>
          </span>
          <Lamp name="notyet" at={config.lamps.notYet} />
          <Lamp name="ready" at={config.lamps.ready} />
          <Lcd value={exams[0].lcd} style={lcdStyle(config.lcd)} />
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
        <a href="#rules" className="mt-0.5 block py-2.5 text-chartreuse underline decoration-2 underline-offset-4">
          See the four rules <span aria-hidden="true">↓</span>
        </a>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
