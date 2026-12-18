import type { RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { PIN_QUERY } from "../see-it-work/motion/setup";
import { playEntrance } from "./motion/entrance";
import { raiseFlood } from "./motion/flood";
import { bindPointer } from "./motion/pointer";

const WIDE = "(min-width: 768px)";

/** Without JavaScript or with reduced motion the section simply rests in its final state. */
export function useTrustMotion(scope: RefObject<HTMLElement | null>) {
  const isNear = useIsNear(scope);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const media = gsap.matchMedia();
      // `isPinned` is only here to rebuild this after section 4 rebuilds its pin, which moves everything below it.
      media.add({ isMoving: MOTION_OK, isWide: WIDE, isPinned: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        raiseFlood(root, Boolean(conditions.isWide));
        return playEntrance(root);
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        bindPointer(root, listeners.signal);
        return () => listeners.abort();
      });
    },
    { dependencies: [isNear], scope },
  );
}
