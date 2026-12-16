import { EASE, gsap, SplitText } from "@/lib/motion";
import { digitsOf } from "../../hero/lcdMotion";
import { pick, type Direction } from "./setup";

type Timeline = gsap.core.Timeline;
type Targets = gsap.TweenTarget;

export const rise = (tl: Timeline, targets: Targets, at: number, direction: Direction, vars: gsap.TweenVars = {}) =>
  tl.from(targets, { opacity: 0, y: 16 * direction, duration: 0.45, ease: EASE.soft, stagger: 0.07, ...vars }, at);

export const pop = (tl: Timeline, targets: Targets, at: number, vars: gsap.TweenVars = {}) =>
  tl.from(targets, { opacity: 0, scale: 0.8, duration: 0.45, ease: EASE.pop, ...vars }, at);

export const riseLines = (tl: Timeline, targets: HTMLElement[], at: number, direction: Direction) => {
  const { lines } = SplitText.create(targets, { type: "lines", aria: "none" });
  rise(tl, lines, at, direction);
};

/** Characters appear one by one in their final places, so typing never moves the layout. */
export const typeIn = (tl: Timeline, targets: HTMLElement[], at: number, duration: number) => {
  const { chars } = SplitText.create(targets, { type: "words,chars", aria: "none" });
  tl.from(chars, { opacity: 0, duration: 0.01, stagger: { amount: duration } }, at);
};

/** Runs `write` from 0 to 1. The first value is written now, so nothing shows its final text early. */
export const drive = (tl: Timeline, write: (progress: number) => void, at: number, duration: number, ease = "power2.out") => {
  const state = { progress: 0 };
  let isDone = false; // the clean-up rewinds the tween once more, and then the final text has to stay
  const onUpdate = () => {
    if (!isDone) write(state.progress);
  };
  const onComplete = () => {
    isDone = true;
  };
  write(0);
  tl.to(state, { progress: 1, duration, ease, onUpdate, onComplete }, at);
};

/* ---------- LCD ---------- */

/** "!" is DSEG7's full-width blank. Slashes and colons are drawn, so they are skipped. */
export const writeReadout = (readout: Element, text: string) => {
  const chars = text.replace(/[/:]/g, "");
  digitsOf(readout).forEach((digit, i) => {
    digit.textContent = chars[i];
  });
};

export const flicker = (tl: Timeline, readouts: Element[], at: number) =>
  tl.fromTo(
    readouts.flatMap((readout) => pick(readout, "[data-lcd-ink]")),
    { opacity: 0 },
    { keyframes: { opacity: [0, 1, 0.2, 1, 0.2, 1] }, duration: 0.25, ease: "none" },
    at,
  );

type Count = { from?: number; to: number; format: (value: number) => string; at: number; duration?: number };

export const countReadout = (tl: Timeline, readout: Element, { from = 0, to, format, at, duration = 0.7 }: Count) =>
  drive(tl, (progress) => writeReadout(readout, format(Math.round(from + (to - from) * progress))), at, duration);

/** Digits run through random segments, then land. Signs and blanks hold still. */
export const scrambleReadout = (tl: Timeline, readout: Element, text: string, at: number) =>
  drive(
    tl,
    (progress) => writeReadout(readout, progress < 1 ? text.replace(/\d/g, () => String(gsap.utils.random(0, 9, 1))) : text),
    at,
    0.3,
    "none",
  );

/* ---------- Sparks ---------- */

const SPARK_FRAMES = [
  { strokeDashoffset: 1, opacity: 1 },
  { strokeDashoffset: 0, opacity: 1, offset: 0.4 },
  { strokeDashoffset: -1, opacity: 1 },
];

/** One-shot browser animation: it leaves no styles behind, so nothing has to be cleaned up. */
export const burst = (root: Element) =>
  pick(root, "[data-spark]").forEach((spark) => spark.animate(SPARK_FRAMES, { duration: 500, easing: "ease-out" }));
