import { EASE, gsap } from "@/lib/motion";

type Timeline = gsap.core.Timeline;

export const find = (root: Element, name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;

/** The circle fills and its check draws itself. */
export const showMet = (tl: Timeline, row: Element, at: number, duration: number) =>
  tl
    .set(find(row, "met-mark"), { opacity: 1 }, at)
    .fromTo(find(row, "met-mark"), { scale: 0.6 }, { scale: 1, duration, ease: EASE.pop, immediateRender: false }, at)
    .fromTo(find(row, "check"), { drawSVG: "0%" }, { drawSVG: "100%", duration: duration * 0.8, ease: "power2.out", immediateRender: false }, at + duration * 0.3);

/** Opens from a circle into its full shape, which is a pill when the rule has a tag. `--rules-open` drives the clip. */
export const showUnmet = (tl: Timeline, row: Element, at: number, duration: number) =>
  tl
    .set(find(row, "unmet-mark"), { opacity: 1 }, at)
    .fromTo(find(row, "unmet-mark"), { "--rules-open": 0 }, { "--rules-open": 1, duration, ease: EASE.soft, immediateRender: false }, at);

export const shake = (tl: Timeline, row: Element, at: number, duration: number) =>
  tl.fromTo(find(row, "shake"), { x: 0 }, { keyframes: { x: [0, -6, 6, -6, 6, -6, 6, 0] }, duration, ease: "none", immediateRender: false }, at);
