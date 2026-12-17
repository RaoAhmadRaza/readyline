import { useEffect, useState, type RefObject } from "react";

/** Desktop is fast enough to set everything up at once, and a pinned section needs its full height early. */
const SMALL_SCREEN = "(max-width: 1023px), (pointer: coarse)";
const ONE_SCREEN = "100% 0px";
const WHOLE_PAGE = "100000px 0px";
const HERO_INTRO_MS = 2500;
const START_EVENTS = ["scroll", "touchstart", "keydown"] as const;

/**
 * Turns true once, when it is time to set up a section's animations: at once on desktop, and on phones
 * when the section is within one screen. Phones also let the hero's intro play first, unless someone scrolls.
 */
export function useIsNear(target: RefObject<HTMLElement | null>) {
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const isSmall = window.matchMedia(SMALL_SCREEN).matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsNear(true);
        observer.disconnect();
      },
      { rootMargin: isSmall ? ONE_SCREEN : WHOLE_PAGE },
    );
    const listeners = new AbortController();
    const watch = () => {
      listeners.abort();
      window.clearTimeout(timer);
      observer.observe(target.current!);
    };
    const timer = window.setTimeout(watch, isSmall ? HERO_INTRO_MS : 0);
    START_EVENTS.forEach((name) => window.addEventListener(name, watch, { signal: listeners.signal, passive: true }));
    return () => {
      listeners.abort();
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [target]);

  return isNear;
}
