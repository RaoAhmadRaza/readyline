"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/** The end of the last part of the motion in mock-result.css. */
const INTRO_MS = 1600;
const SKIP_EVENTS = ["pointerdown", "keydown", "wheel"] as const;

const noSubscribe = () => () => {};
const seenKey = (attempt: string) => `rl:mock-result-seen:${attempt}`;

function hasSeen(attempt: string) {
  try {
    return window.localStorage.getItem(seenKey(attempt)) !== null;
  } catch {
    return true; // storage blocked: it could never be remembered, so it doesn't play
  }
}

/**
 * The result's motion, once for each mock and only when the learner comes from another page of the site. The page is
 * complete without it, so a refresh, blocked storage or no JavaScript shows the end at once. Any tap, key or wheel skips.
 */
export function Intro({ attempt, children }: { attempt: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  /** False while a page sent by the server starts up. */
  const isFromInside = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [isPlaying, setIsPlaying] = useState(() => isFromInside && !hasSeen(attempt));
  const [isArrival] = useState(isFromInside);

  useEffect(() => {
    try {
      window.localStorage.setItem(seenKey(attempt), "1");
    } catch {
      // storage blocked
    }
  }, [attempt]);

  useEffect(() => {
    // The button that led here still has the focus, on a page that is about to be hidden.
    if (isArrival && !root.current!.contains(document.activeElement)) root.current!.querySelector("h1")?.focus({ preventScroll: true });
  }, [isArrival]);

  useEffect(() => {
    if (!isPlaying) return;
    const stop = (event?: Event) => {
      if (event instanceof KeyboardEvent && event.repeat) return; // still held from "Submit my mock"
      setIsPlaying(false);
    };
    // Not cleared on cleanup: a page kept hidden after leaving must not play again when Back shows it.
    window.setTimeout(stop, INTRO_MS);
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
    return () => SKIP_EVENTS.forEach((type) => window.removeEventListener(type, stop, { capture: true }));
  }, [isPlaying]);

  return (
    <div ref={root} className="mock-result-in" data-intro={isPlaying ? "play" : undefined}>
      {children}
    </div>
  );
}
