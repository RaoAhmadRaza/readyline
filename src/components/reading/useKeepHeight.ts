import { useEffect, type RefObject } from "react";
import { ScrollTrigger } from "@/lib/motion";

const WIDE = "(min-width: 768px)";
const SETTLE_MS = 200;

/**
 * The card grows when an answer is given. From then on its slot keeps that height, so trying again or
 * switching samples never moves the page below.
 */
export function useKeepHeight(slot: RefObject<HTMLElement | null>, card: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const frame = slot.current!;
    let width = 0;
    let kept = 0;
    let pageTimer = 0;

    const observer = new ResizeObserver(([entry]) => {
      const { inlineSize, blockSize } = entry.borderBoxSize[0];
      const before = kept;
      kept = inlineSize === width ? Math.max(kept, blockSize) : blockSize;
      const isFirst = width === 0;
      width = inlineSize;
      if (window.matchMedia(WIDE).matches) frame.style.minHeight = `${kept}px`;
      else frame.style.removeProperty("min-height");

      // Sections further down measure their triggers from the page height.
      if (isFirst || kept === before) return;
      window.clearTimeout(pageTimer);
      pageTimer = window.setTimeout(() => ScrollTrigger.refresh(), SETTLE_MS);
    });
    observer.observe(card.current!);
    return () => {
      observer.disconnect();
      window.clearTimeout(pageTimer);
    };
  }, [slot, card]);
}
