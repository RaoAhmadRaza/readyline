import { useEffect, useRef, type RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { driftCloud } from "../hero/motion/idle";
import { bindEntrances, scrubPhones } from "./motion/entrance";
import { bindPointer } from "./motion/pointer";
import { createTicker } from "./motion/ticker";

/** All section-wide motion, in one GSAP context that cleans up on unmount. */
export function useExplainedMotion(scope: RefObject<HTMLElement | null>, isLive: boolean) {
  const loops = useRef<gsap.core.Animation[]>([]);
  const live = useRef(isLive);
  const isNear = useIsNear(scope);

  useEffect(() => {
    live.current = isLive;
    loops.current.forEach((loop) => loop.paused(!isLive));
  }, [isLive]);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        const ticker = createTicker(root);
        loops.current = [ticker.loop, ...gsap.utils.toArray<Element>(root.querySelectorAll("[data-cloud]")).map(driftCloud)];
        loops.current.forEach((loop) => loop.paused(!live.current));
        bindEntrances(root);
        return () => {
          ticker.stop();
          loops.current = [];
        };
      });
      media.add(`${MOTION_OK} and (min-width: 1024px)`, () => scrubPhones(root, 1));
      media.add(`${MOTION_OK} and (min-width: 768px) and (max-width: 1023px)`, () => scrubPhones(root, 0.5));
      media.add(`${FINE_POINTER} and (min-width: 768px)`, () => {
        const listeners = new AbortController();
        bindPointer(root, listeners.signal);
        return () => listeners.abort();
      });
    },
    { dependencies: [isNear], scope },
  );
}
