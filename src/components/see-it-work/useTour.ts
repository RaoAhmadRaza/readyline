import { useRef, useState, type RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { demoSteps, LAST_STEP } from "./demoSteps";
import { playEntrance } from "./motion/entrance";
import { createAutoplay, createPin, type Mode } from "./motion/modes";
import { bindPointer, bindSwipe } from "./motion/pointer";
import { pick, PIN_QUERY } from "./motion/setup";
import { createStage, placeMarker, type Stage } from "./motion/stage";

/**
 * Which step shows, and what moves it: scrolling (pin), a timer (autoplay) or only the tabs
 * (reduced motion). Without JavaScript or with reduced motion the tour rests on the verdict.
 */
export function useTour(scope: RefObject<HTMLElement | null>) {
  const [step, setStep] = useState(LAST_STEP);
  const [notice, setNotice] = useState("");
  const shown = useRef(LAST_STEP);
  const mode = useRef<Mode>(undefined);
  const stage = useRef<Stage>(undefined);
  const hasEntered = useRef(false);
  const isInstant = useRef(false);
  const isNear = useIsNear(scope);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;

      // Tab widths change with the window and when the font arrives.
      const resize = new ResizeObserver(() => placeMarker(root, shown.current)());
      pick(root, "[data-tabs], [role='tablist']").forEach((el) => resize.observe(el));

      const media = gsap.matchMedia();
      media.add({ isMoving: MOTION_OK, isPinned: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        const listeners = new AbortController();
        const actors = createStage(root);
        stage.current = actors;

        // Anyone who starts using a step gets its finished state at once.
        const panels = root.querySelector("[data-panels]")!;
        ["pointerdown", "keydown", "focusin"].forEach((name) =>
          panels.addEventListener(name, actors.settle, { signal: listeners.signal, capture: true }),
        );

        const getStep = () => shown.current;
        const autoplay = conditions.isPinned ? undefined : createAutoplay({ root, onStep: setStep, getStep });
        const current = autoplay ?? createPin({ root, onStep: setStep });
        mode.current = current;
        if (autoplay) {
          if (!hasEntered.current) setStep(0);
          const swipe = (by: 1 | -1) => current.select(Math.min(LAST_STEP, Math.max(0, shown.current + by)), false);
          bindSwipe(root, swipe, listeners.signal);
        }

        const begin = () => {
          hasEntered.current = true;
          actors.enter(shown.current, 1);
          autoplay?.start();
        };
        if (hasEntered.current) autoplay?.start();
        else playEntrance(root, begin);

        ScrollTrigger.create({
          trigger: root,
          start: "top bottom",
          end: "bottom top",
          onToggle: ({ isActive }) => root.toggleAttribute("data-live", isActive),
        });

        return () => {
          listeners.abort();
          current.stop();
          actors.stop();
          root.removeAttribute("data-live");
          mode.current = undefined;
          stage.current = undefined;
        };
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        bindPointer(root, listeners.signal);
        return () => listeners.abort();
      });
      return () => resize.disconnect();
    },
    { dependencies: [isNear], scope },
  );

  useGSAP(
    () => {
      const from = shown.current;
      shown.current = step;
      if (from === step) return;
      if (hasEntered.current && stage.current && !isInstant.current) stage.current.change(from, step);
      else if (stage.current) stage.current.jump(step);
      else placeMarker(scope.current!, step)();
      isInstant.current = false;
    },
    { dependencies: [step], scope },
  );

  const select = (next: number, isQuick: boolean) => {
    isInstant.current = isQuick && next !== step;
    setNotice(`Step ${next + 1} of ${demoSteps.length}: ${demoSteps[next].name}`);
    if (mode.current) mode.current.select(next, isQuick);
    else setStep(next);
  };

  return { notice, select, step };
}
