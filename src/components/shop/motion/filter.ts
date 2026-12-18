import { gsap, prefersReducedMotion } from "@/lib/motion";
import { Flip, pick } from "../../see-it-work/motion/setup";

const MOVE = { duration: 0.5, ease: "power3.out" };

/** Call before the filter changes. Returns the function that plays the change once the page shows the new cards. */
export function recordFilter(root: HTMLElement) {
  const cells = pick(root, "[data-cell]");
  const isStill = prefersReducedMotion();
  const before = Flip.getState(cells, { props: "opacity", simple: true });
  const fill = Flip.getState(root.querySelector("[data-filter-fill]"), { simple: true });

  return () => {
    if (isStill) {
      gsap.from(cells.filter(({ offsetWidth }) => offsetWidth > 0), { opacity: 0, duration: 0.2, clearProps: "opacity" });
      return;
    }
    Flip.from(fill, { targets: root.querySelector("[data-filter-fill]"), ...MOVE, clearProps: "all" });
    Flip.from(before, {
      targets: cells,
      ...MOVE,
      stagger: 0.04,
      absolute: true,
      absoluteOnLeave: true,
      onEnter: (entering) => gsap.fromTo(entering, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, ...MOVE, clearProps: "opacity,transform" }),
      onLeave: (leaving) => gsap.fromTo(leaving, { opacity: 1, scale: 1 }, { opacity: 0, scale: 0.9, ...MOVE, duration: 0.3 }),
      onComplete: () => void gsap.set(cells, { clearProps: "all" }),
      onInterrupt: () => void gsap.set(cells, { clearProps: "all" }),
    });
  };
}
