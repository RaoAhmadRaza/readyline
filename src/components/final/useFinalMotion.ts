import { useEffect, useRef, type RefObject } from "react";
import { bindMagnetic } from "@/lib/magnetic";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { flickerLcd } from "../hero/motion/idle";
import { createLean } from "../hero/motion/pointer";
import { PIN_QUERY, pick } from "../see-it-work/motion/setup";
import { createStory, type Story } from "./motion/story";

const SWITCH_TILT = 6;

/** The steady READY light swells a little. Created paused. */
const breatheReady = (root: HTMLElement) =>
  gsap.fromTo(root.querySelector("[data-lamp='ready'] [data-glow]"), { opacity: 1 }, { opacity: 0.8, duration: 2.4, ease: "sine.inOut", repeat: -1, yoyo: true, paused: true });

/** Section-wide motion: the scroll story, the idle loops and the pointer. */
export function useFinalMotion(scope: RefObject<HTMLElement | null>, isLive: boolean) {
  const isNear = useIsNear(scope);
  const story = useRef<Story>(undefined);
  const loops = useRef<gsap.core.Animation[]>([]);
  const live = useRef(isLive);
  const isUsed = useRef(false);

  // The loops wait until the switch is at READY.
  const updateLoops = () => {
    const isPlaying = live.current && !scope.current!.hasAttribute("data-waiting");
    loops.current.forEach((loop) => loop.paused(!isPlaying));
  };

  useEffect(() => {
    live.current = isLive;
    updateLoops();
  });

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const media = gsap.matchMedia();
      // `isPinned` is only here to rebuild this after the pinned sections above rebuild, which moves this one.
      media.add({ isMoving: MOTION_OK, isPinned: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        loops.current = [breatheReady(root), flickerLcd(root)];
        if (!isUsed.current) story.current = createStory(root, updateLoops);
        updateLoops();
        return () => {
          story.current?.stop();
          story.current = undefined;
          loops.current = [];
        };
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        const { signal } = listeners;
        const lean = createLean(root, SWITCH_TILT);
        root.addEventListener(
          "pointermove",
          ({ clientX, clientY, buttons }) => {
            // Hold still before the payoff and while the lever is dragged.
            if (!buttons && !root.hasAttribute("data-waiting")) lean(clientX, clientY);
          },
          { signal, passive: true },
        );
        pick(root, "[data-magnetic]").forEach((button) => bindMagnetic(button, signal));
        return () => listeners.abort();
      });
    },
    { dependencies: [isNear], scope },
  );

  const finishStory = () => {
    if (isUsed.current) return;
    isUsed.current = true;
    story.current?.finish();
  };
  return { finishStory };
}
