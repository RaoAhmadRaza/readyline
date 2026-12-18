import { useEffect, useState, type RefObject } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const EVERY_MS = 9000;
const SHOWN_MS = 1800;

/** Now and then one badge turns to "A" and back, until the visitor first reaches the cards. Returns that stop. */
export function useIdleFlip(root: RefObject<HTMLElement | null>, isLive: boolean) {
  const [isStopped, setIsStopped] = useState(false);

  useEffect(() => {
    if (!isLive || isStopped || prefersReducedMotion()) return;
    let back: number;
    let card: Element | undefined;
    const flip = () => {
      const cards = root.current!.querySelectorAll("[data-grid] [data-cell]");
      card = cards[Math.floor(Math.random() * cards.length)];
      card.setAttribute("data-idle", "");
      back = window.setTimeout(() => card?.removeAttribute("data-idle"), SHOWN_MS);
    };
    const timer = window.setInterval(flip, EVERY_MS);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(back);
      card?.removeAttribute("data-idle");
    };
  }, [root, isLive, isStopped]);

  return () => setIsStopped(true);
}
