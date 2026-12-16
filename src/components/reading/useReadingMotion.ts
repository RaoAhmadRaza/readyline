import { useEffect, useRef, useState, type RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import { createEntrance } from "./motion/entrance";
import { bindPointer } from "./motion/pointer";
import { scrubSection } from "./motion/scroll";
import { playSwapIn, playSwapOut } from "./motion/swap";

const REVEAL_AT = 0.7; // share of the window height the section top must pass

/** True once the section is within one screen of the viewport. */
function useIsNear(target: RefObject<HTMLElement | null>) {
  const [isNear, setIsNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsNear(true);
        observer.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(target.current!);
    return () => observer.disconnect();
  }, [target]);
  return isNear;
}

/** Section-wide motion. `run` goes up by one each time a new sample is on the page. */
export function useReadingMotion(scope: RefObject<HTMLElement | null>, run: number) {
  const isNear = useIsNear(scope);
  const entrance = useRef<gsap.core.Timeline>(undefined);
  const swap = useRef<gsap.core.Timeline>(undefined);

  const { contextSafe } = useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      // The caret's blink is the only loop. CSS runs it while the section is on screen.
      ScrollTrigger.create({ trigger: root, start: "top bottom", end: "bottom top", onToggle: ({ isActive }) => root.toggleAttribute("data-live", isActive) });

      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        scrubSection(root);
        // Reloaded or linked to mid-page: the section is already in view, so hiding it to reveal it again would flash.
        if (root.getBoundingClientRect().top < window.innerHeight * REVEAL_AT) return;
        const intro = createEntrance(root);
        entrance.current = intro;
        ScrollTrigger.create({ trigger: root, start: `top ${REVEAL_AT * 100}%`, once: true, onEnter: () => intro.play() });

        // Clicking or tabbing into the section never has to wait for the reveal.
        const listeners = new AbortController();
        const finish = () => {
          intro.progress(1);
          listeners.abort();
        };
        ["pointerdown", "focusin"].forEach((name) => root.addEventListener(name, finish, { signal: listeners.signal, capture: true }));
        return () => listeners.abort();
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        bindPointer(root, listeners.signal);
        return () => listeners.abort();
      });
    },
    { dependencies: [isNear], scope },
  );

  useGSAP(
    () => {
      if (run > 0 && !prefersReducedMotion()) swap.current = playSwapIn(scope.current!);
    },
    { dependencies: [run], scope },
  );

  /** Clears the old sample, then calls `onGone` to put the new one on the page. */
  const swapOut = (onGone: () => void) => {
    if (prefersReducedMotion()) return onGone();
    entrance.current?.progress(1);
    swap.current?.kill();
    contextSafe(() => {
      swap.current = playSwapOut(scope.current!, onGone);
    })();
  };

  return { swapOut };
}
