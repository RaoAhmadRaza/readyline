import { EASE, gsap } from "@/lib/motion";
import { typeCode } from "./typing";

/** The old sample leaves: code lines go from the bottom up, the file name rolls out, the question fades. */
export const playSwapOut = (root: HTMLElement, onGone: () => void) => {
  const $ = gsap.utils.selector(root);
  return gsap
    .timeline({ defaults: { overwrite: true }, onComplete: onGone })
    .to($("[data-caret]"), { opacity: 0, duration: 0.05 }, 0)
    .to($("[data-line]").reverse(), { opacity: 0, y: -6, duration: 0.12, stagger: 0.03 }, 0)
    .to($("[data-file]"), { yPercent: -110, duration: 0.3, ease: "power2.in" }, 0)
    .to($("[data-question]"), { opacity: 0, duration: 0.3, ease: "none" }, 0);
};

/** The new sample arrives, typed at twice the first speed. */
export const playSwapIn = (root: HTMLElement) => {
  const $ = gsap.utils.selector(root);
  return gsap
    .timeline()
    .from($("[data-file]"), { yPercent: 110, duration: 0.4, ease: EASE.out, clearProps: "transform" }, 0)
    .from($("[data-question]"), { opacity: 0, duration: 0.35, ease: "none", clearProps: "opacity" }, 0)
    .add(typeCode(root, 2), 0);
};
