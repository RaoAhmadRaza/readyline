import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useRef, type RefObject } from "react";
import { EASE, gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";

gsap.registerPlugin(MotionPathPlugin);

const SLIDE_SECONDS = 0.25;
const TRAVEL_SECONDS = 0.4;
const BOW = 0.18; // how far the curved path swings out, as a share of its length

/** A path that bows to one side, so long trips read as travel and not as a jump. */
const curve = (x: number, y: number, toX: number, toY: number) => [
  { x, y },
  { x: (x + toX) / 2 + (toY - y) * BOW, y: (y + toY) / 2 - (toX - x) * BOW },
  { x: toX, y: toY },
];

/** Keeps the ring on the current square: it slides for clicks and arrows, and travels for "Go to…". */
export function useRing(grid: RefObject<HTMLElement | null>, current: number, isTravelling: boolean) {
  const ring = useRef<HTMLDivElement>(null);
  const latest = useRef(current);
  const placeOf = (n: number) => {
    const square = grid.current!.querySelector<HTMLElement>(`[data-square="${n}"]`)!;
    return { x: square.offsetLeft, y: square.offsetTop, width: square.offsetWidth, height: square.offsetHeight };
  };

  useGSAP(() => {
    const observer = new ResizeObserver(() => {
      gsap.killTweensOf(ring.current);
      gsap.set(ring.current, { ...placeOf(latest.current), visibility: "visible" });
    });
    observer.observe(grid.current!);
    return () => observer.disconnect();
  });

  useGSAP(
    () => {
      if (latest.current === current) return;
      latest.current = current;
      const { x, y } = placeOf(current);
      if (prefersReducedMotion()) return void gsap.set(ring.current, { x, y });
      const from = (axis: "x" | "y") => Number(gsap.getProperty(ring.current, axis));
      gsap.to(ring.current, {
        overwrite: true,
        ...(isTravelling
          ? { motionPath: { path: curve(from("x"), from("y"), x, y) }, duration: TRAVEL_SECONDS, ease: "power2.inOut" }
          : { x, y, duration: SLIDE_SECONDS, ease: EASE.soft }),
      });
    },
    { dependencies: [current, isTravelling] },
  );

  return ring;
}
