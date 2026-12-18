import { useRef, type RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { bindPointer } from "../home/motion/pointer";
import { pick, PIN_QUERY } from "../see-it-work/motion/setup";
import { dealCards, riseCards, toggleMore } from "./motion/cards";
import { enterText } from "./motion/entrance";

const REVEAL_AT = 0.7; // share of the window height
const PERSPECTIVE = 1200;

/** Without JavaScript or with reduced motion everything rests in place, markers included. */
export function useFaqMotion(scope: RefObject<HTMLElement | null>, isOpen: boolean) {
  const isNear = useIsNear(scope);
  const wasOpen = useRef(isOpen);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const grid = root.querySelector<HTMLElement>("[data-grid]")!;
      const media = gsap.matchMedia();

      // `isPinned` rebuilds this after the pinned sections above rebuild, because they move everything below them.
      media.add({ isMoving: MOTION_OK, isOneColumn: "(max-width: 767px)", isDesktop: "(min-width: 1024px)", isPinned: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        // Reloaded or resized after it was reached: what has been seen must not hide and come back.
        if (root.getBoundingClientRect().top < window.innerHeight * REVEAL_AT) return;
        enterText(root);
        if (conditions.isOneColumn) riseCards(grid);
        else if (conditions.isDesktop) dealCards(grid, root, "top 70%", 0.3);
        else dealCards(grid, grid, "top 75%", 0);
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        gsap.set(pick(root, "[data-tilt]"), { transformPerspective: PERSPECTIVE });
        bindPointer(root, listeners.signal);
        return () => listeners.abort();
      });
    },
    { dependencies: [isNear], scope },
  );

  useGSAP(
    () => {
      if (wasOpen.current === isOpen) return;
      wasOpen.current = isOpen;
      toggleMore(scope.current!.querySelector<HTMLElement>("[data-more]")!, isOpen);
    },
    { dependencies: [isOpen], scope },
  );
}
