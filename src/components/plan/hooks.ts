import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { todayIn } from "./logic";

const noSubscribe = () => () => {};

/** The browser's time zone and language; `null` while server-rendering, so the HTML always matches. */
export function useBrowserEnv() {
  const timeZone = useSyncExternalStore(noSubscribe, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => null);
  const locale = useSyncExternalStore(noSubscribe, () => navigator.language, () => null);
  return timeZone === null || locale === null ? null : { timeZone, locale };
}

/** Today in `timeZone` ("YYYY-MM-DD"); `null` on the server, where the visitor's day is unknown. */
export const useToday = (timeZone: string) =>
  useSyncExternalStore(noSubscribe, () => todayIn(timeZone), () => null);

/** Keyboard heuristic: the visual viewport shrank by more than 150 px. */
const KEYBOARD_GAP_PX = 150;

const subscribeViewport = (listener: () => void) => {
  window.visualViewport?.addEventListener("resize", listener);
  return () => window.visualViewport?.removeEventListener("resize", listener);
};

export const useKeyboardOpen = () =>
  useSyncExternalStore(
    subscribeViewport,
    () => {
      const viewport = window.visualViewport;
      // Pinch-zoom shrinks the viewport too; only an unzoomed shrink is the keyboard.
      return !!viewport && viewport.scale === 1 && window.innerHeight - viewport.height > KEYBOARD_GAP_PX;
    },
    () => false,
  );

/** One polite live region for the page. `delay` debounces fast changes (the total, the days line). */
export function useAnnouncer() {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const announce = useCallback((text: string, delay = 0) => {
    window.clearTimeout(timer.current);
    // Empty first, so the same text twice (two clicks on one shortcut) is announced again.
    setMessage("");
    timer.current = window.setTimeout(() => setMessage(text), Math.max(delay, 50));
  }, []);
  return { message, announce };
}
