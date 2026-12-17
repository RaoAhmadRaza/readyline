import { useEffect, useRef, type RefObject } from "react";
import { FINE_POINTER, gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { useIsNear } from "@/lib/useIsNear";
import { breatheLamp, flickerLcd } from "../hero/motion/idle";
import { PIN_QUERY } from "../see-it-work/motion/setup";
import { playEntrance } from "./motion/entrance";
import { bindPointer } from "./motion/pointer";
import { createStory, type Story } from "./motion/story";

type Options = {
  isLive: boolean;
  isPlayground: boolean;
  /** Draws the playground's state again after the screen size has rebuilt the story. */
  onRebuild: () => void;
};

/** Section-wide motion: the pinned story or the entrance, the idle loops and the pointer. */
export function useRulesMotion(scope: RefObject<HTMLElement | null>, { isLive, isPlayground, onRebuild }: Options) {
  const isNear = useIsNear(scope);
  const story = useRef<Story>(undefined);
  const loops = useRef<gsap.core.Animation[]>([]);
  const live = useRef(isLive);
  const playing = useRef(isPlayground);
  const rebuild = useRef(onRebuild);

  useEffect(() => {
    live.current = isLive;
    loops.current.forEach((loop) => loop.paused(!isLive));
  }, [isLive]);

  useEffect(() => {
    rebuild.current = onRebuild;
  });

  // Once scrolled out of sight, the story is ready to be told again. A hidden tab doesn't count.
  useEffect(() => {
    playing.current = isPlayground;
    if (isPlayground) story.current?.finish(true);
    else if (!isLive && !document.hidden) story.current?.release();
  }, [isLive, isPlayground]);

  useGSAP(
    () => {
      if (!isNear) return;
      const root = scope.current!;
      const media = gsap.matchMedia();
      media.add({ isMoving: MOTION_OK, isPinned: PIN_QUERY }, ({ conditions }) => {
        if (!conditions?.isMoving) return;
        loops.current = [breatheLamp(root), flickerLcd(root)];
        loops.current.forEach((loop) => loop.paused(!live.current));
        if (conditions.isPinned) story.current = createStory(root);
        else if (!playing.current) playEntrance(root);
        if (playing.current) {
          story.current?.finish(true);
          rebuild.current();
        }
        return () => {
          story.current = undefined;
          loops.current = [];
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

  return { finishStory: () => story.current?.finish(false) };
}
