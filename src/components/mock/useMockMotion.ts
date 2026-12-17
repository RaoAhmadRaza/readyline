import { useRef, type RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { PIN_QUERY } from "../see-it-work/motion/setup";
import { playEntrance, playParallax } from "./motion/entrance";
import { bindTilt } from "./motion/pointer";
import { createWave } from "./motion/wave";

const DESKTOP = "(min-width: 1024px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

/** `onStart` lets the clock run: once the grid has filled, or at once with reduced motion. */
export function useMockMotion(scope: RefObject<HTMLElement | null>, onStart: (hasStarted: true) => void) {
  const isNear = useIsNear(scope);
  const isFilled = useRef(false);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const media = gsap.matchMedia();
      media.add(REDUCED, () => {
        isFilled.current = true;
        onStart(true);
      });
      media.add(MOTION_OK, () => playEntrance(root));
      // `isPinned` is only here to rebuild this after section 4 rebuilds its pin, which moves everything below it.
      // refreshPriority would do it too, but it re-sorts the whole page and stops the clock in section 4.
      media.add({ isMoving: MOTION_OK, isDesktop: DESKTOP, isPinned: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        if (conditions.isDesktop) playParallax(root);
        if (isFilled.current) return;
        const listeners = new AbortController();
        const wave = createWave(root, Boolean(conditions.isDesktop), () => {
          isFilled.current = true;
          onStart(true);
        });
        // The first touch of the demo ends the wave, so scrolling never fights the visitor.
        ["pointerdown", "keydown", "focusin"].forEach((name) => root.addEventListener(name, wave.settle, { signal: listeners.signal, capture: true, once: true }));
        return () => {
          listeners.abort();
          wave.clear();
        };
      });
      media.add(FINE_POINTER, () => bindTilt(root));
    },
    { dependencies: [isNear], scope },
  );
}
