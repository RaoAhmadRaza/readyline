import type { Diagram } from "@/data/codeSamples";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { EASE, gsap } from "@/lib/motion";

gsap.registerPlugin(DrawSVGPlugin);

const TRAVEL_SECONDS = 1.8;

/** When a power1.inOut move has covered this share of the way. */
const arrivalTime = (share: number) => (share < 0.5 ? Math.sqrt(share / 2) : 1 - Math.sqrt((1 - share) / 2));

const POP = { opacity: 1, scale: 1, duration: 0.45, ease: EASE.pop };

/** A dot runs along the line. Each station lights up as the dot arrives, and the last one gains its tag. */
function playFlow(root: HTMLElement, motion: gsap.core.Timeline) {
  const $ = gsap.utils.selector(root);
  const dots: HTMLElement[] = $("[data-dot]");
  const labels: HTMLElement[] = $("[data-label]");
  const last = dots.length - 1;
  // Layout offsets, not screen positions: the card may be tilted or still growing.
  const centre = (dot: HTMLElement) => {
    const station = dot.offsetParent as HTMLElement;
    return {
      x: station.offsetLeft + dot.offsetLeft + dot.offsetWidth / 2,
      y: station.offsetTop + dot.offsetTop + dot.offsetHeight / 2,
    };
  };

  motion
    .fromTo($("[data-traveller]"), { ...centre(dots[0]), opacity: 1 }, { ...centre(dots[last]), duration: TRAVEL_SECONDS, ease: "power1.inOut" }, 0)
    .to($("[data-traveller]"), { opacity: 0, duration: 0.2 });
  dots.forEach((dot, i) => {
    const at = arrivalTime(i / last) * TRAVEL_SECONDS;
    motion.fromTo(dot, { "--lit": 0, scale: 0.7 }, { "--lit": 1, scale: 1, duration: 0.4, ease: EASE.pop }, at);
    motion.fromTo(labels[i], { opacity: 0.45 }, { opacity: 1, duration: 0.25 }, at);
  });
  motion.fromTo($("[data-tag]"), { opacity: 0, scale: 0 }, POP, TRAVEL_SECONDS);
}

/** The slot is outlined, then your content lifts and drops into it. */
const playNest = (root: HTMLElement, motion: gsap.core.Timeline) => {
  const $ = gsap.utils.selector(root);
  motion
    .fromTo($("[data-outline]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.inOut" })
    .fromTo($("[data-block]"), { opacity: 0, y: -14, rotation: -5 }, { opacity: 1, y: -34, duration: 0.35, ease: EASE.soft }, 0.35)
    .to($("[data-block]"), { y: 0, rotation: 0, duration: 0.9, ease: EASE.spring }, 0.8);
};

/** An arrow leaves app_custom, moves one step along the path and lights up the cartridge it reaches. */
const playChain = (root: HTMLElement, motion: gsap.core.Timeline) => {
  const $ = gsap.utils.selector(root);
  motion
    .fromTo($("[data-link] .reading-rail"), { "--run": 0 }, { "--run": 1, duration: 0.9, ease: "power2.inOut" })
    .fromTo($("[data-target] [data-chip]"), { "--lit": 0, scale: 0.94 }, { "--lit": 1, scale: 1, duration: 0.4, ease: EASE.pop }, 0.8)
    .fromTo($("[data-target] [data-tag]"), { opacity: 0, scale: 0 }, POP, 0.95);
};

const PLAYERS = { flow: playFlow, nest: playNest, chain: playChain };

/** Plays a diagram into the finished state that CSS already shows. */
export const playDiagram = (root: HTMLElement, kind: Diagram["kind"], delay: number) => {
  const motion = gsap.timeline({ delay });
  PLAYERS[kind](root, motion);
  return motion;
};
