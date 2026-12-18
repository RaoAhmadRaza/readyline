import type { RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { pick } from "../see-it-work/motion/setup";
import { bindPointer } from "./motion/pointer";
import { playEntrance } from "./motion/entrance";

const REVEAL_LINE = 0.3; // the entrance starts when the section is this far up the window
const PHONE = `${MOTION_OK} and (max-width: 767px) and (pointer: coarse)`; // never together with FINE_POINTER
const SCROLL_REACH = 0.8; // share of a layer's depth, in both directions

/** On phones the layers of each cover drift with the scroll instead of the pointer. */
const driftCovers = (root: HTMLElement) =>
  pick(root, "[data-depth]").forEach((layer) => {
    const reach = Number(layer.dataset.depth) * SCROLL_REACH;
    gsap.fromTo(layer, { y: reach }, { y: -reach, ease: "none", scrollTrigger: { trigger: layer.closest("[data-cover]"), start: "top bottom", end: "bottom top", scrub: true } });
  });

/** Without JavaScript or with reduced motion the section simply shows its final state. */
export function useShopMotion(scope: RefObject<HTMLElement | null>) {
  const isNear = useIsNear(scope);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const media = gsap.matchMedia();

      media.add(MOTION_OK, (context) => {
        const { top, bottom } = root.getBoundingClientRect();
        // Reloaded in the middle of the section: what is already in view must not hide and come back.
        if (top < window.innerHeight * (1 - REVEAL_LINE) && bottom > 0) return;
        root.setAttribute("data-asleep", "");
        // An observer instead of a ScrollTrigger: pinned sections above cannot shift its start.
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            context.add(() => playEntrance(root));
          },
          { rootMargin: `0px 0px -${REVEAL_LINE * 100}% 0px` },
        );
        observer.observe(root);
        return () => {
          observer.disconnect();
          root.removeAttribute("data-asleep");
        };
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        bindPointer(root, listeners.signal);
        return () => listeners.abort();
      });
      media.add(PHONE, () => driftCovers(root));
    },
    { dependencies: [isNear], scope },
  );
}
