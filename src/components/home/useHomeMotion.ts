import type { RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { pick, PIN_QUERY } from "../see-it-work/motion/setup";
import { enterHeading } from "./motion/heading";
import { bindPointer } from "./motion/pointer";
import { createStory, riseCards } from "./motion/story";
import { settle, sleep, wake } from "./motion/wake";

const REVEAL_AT = 0.7; // share of the window height

const savesData = () => window.matchMedia("(prefers-reduced-data: reduce)").matches;

/** Without JavaScript or with reduced motion the cards simply rest in their final layout. */
export function useHomeMotion(scope: RefObject<HTMLElement | null>) {
  const isNear = useIsNear(scope);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const cells = pick(root, "[data-cell]");
      const bento = root.querySelector<HTMLElement>("[data-bento]")!;
      const media = gsap.matchMedia();

      media.add({ isMoving: MOTION_OK, canPin: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        const isPinned = conditions.canPin && !savesData();
        const { bottom, top } = root.getBoundingClientRect();
        // Reloaded or resized mid-section: what is already in view must not hide and come back.
        const isSeen = top < window.innerHeight * REVEAL_AT && bottom > 0;
        const listeners = new AbortController();
        const { signal } = listeners;
        const stopHeading = isSeen ? undefined : enterHeading(root);

        if (!isSeen) cells.forEach(sleep);
        if (isPinned) {
          root.setAttribute("data-story", "");
          const { scrollTrigger } = createStory(root);
          // Tabbing into a card opens the bento at once, so focus never sits on a tiny control.
          const open = ({ target }: FocusEvent) => {
            const isKeyboard = (target as Element).matches(":focus-visible");
            if (isKeyboard && scrollTrigger!.progress < 1) window.scrollTo({ top: scrollTrigger!.end, behavior: "instant" });
          };
          bento.addEventListener("focusin", open as EventListener, { signal });
        } else if (!isSeen) riseCards(root);

        // Anyone who starts using a card never waits for its entrance. The other cards keep theirs.
        const hurry = ({ target }: Event) => {
          const cell = (target as Element).closest<HTMLElement>("[data-cell]");
          if (cell) wake(cell);
        };
        ["pointerdown", "focusin"].forEach((name) => bento.addEventListener(name, hurry, { signal, capture: true }));

        return () => {
          listeners.abort();
          stopHeading?.();
          cells.forEach(settle);
          ["data-story", "data-flying", "data-settled", "data-stuck"].forEach((name) => root.removeAttribute(name));
        };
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
