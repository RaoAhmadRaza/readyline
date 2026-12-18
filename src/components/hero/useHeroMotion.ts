import { useEffect, useRef, type RefObject } from "react";
import type { Exam } from "@/data/exams";
import { FINE_POINTER, gsap, MOTION_OK, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { createIdle } from "./motion/idle";
import { playIntro } from "./motion/intro";
import { bindPointer } from "./motion/pointer";
import { scrubHero, trackNav } from "./motion/scroll";
import { wiggleOnReturn } from "./motion/wiggle";

type Options = { exam: Exam; isLive: boolean; isDebug: boolean };

/** All hero-wide motion, in one GSAP context that cleans up on unmount. */
export function useHeroMotion(scope: RefObject<HTMLDivElement | null>, { exam, isLive, isDebug }: Options) {
  const idle = useRef<ReturnType<typeof createIdle>>(undefined);
  const intro = useRef<ReturnType<typeof playIntro>>(undefined);
  const isIdleReady = useRef(false);
  const live = useRef(isLive);
  const score = useRef<string>(exam.lcd);

  useEffect(() => {
    live.current = isLive;
    if (isIdleReady.current) idle.current?.setPlaying(isLive);
  }, [isLive]);

  useGSAP(
    () => {
      const root = scope.current!;
      const hero = root.querySelector<HTMLElement>("[data-hero]")!;
      trackNav(root.querySelector<HTMLElement>("[data-nav]")!);

      if (isDebug) {
        root.removeAttribute("data-pending");
        return;
      }

      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        scrubHero(root, hero);
        idle.current = createIdle(root);
        intro.current = playIntro(root, score.current, () => {
          isIdleReady.current = true;
          idle.current?.setPlaying(live.current);
        });
        const stopListening = wiggleOnReturn(root);
        return () => {
          stopListening();
          intro.current?.stop(score.current);
          isIdleReady.current = false;
        };
      });
      media.add(FINE_POINTER, () => {
        const listeners = new AbortController();
        bindPointer(root, hero, listeners.signal);
        return () => listeners.abort();
      });
    },
    { dependencies: [isDebug], scope, revertOnUpdate: true },
  );

  // Small nod from the button when the learner switches exam.
  const bumpedFor = useRef<string>(exam.slug);
  useGSAP(
    () => {
      if (bumpedFor.current === exam.slug) return;
      bumpedFor.current = exam.slug;
      score.current = exam.lcd;
      // Picked mid-intro: end the first score's count, so it cannot overwrite the new one.
      intro.current?.finishScore();
      if (prefersReducedMotion()) return;
      gsap.fromTo("[data-cta]", { scale: 1 }, { keyframes: { scale: [1, 1.04, 1] }, duration: 0.35, ease: "power2.out" });
    },
    { dependencies: [exam.slug], scope },
  );
}
