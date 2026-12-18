"use client";

import { gsap, prefersReducedMotion } from "@/lib/motion";
import { BACK_TO_TOP } from "../hero/motion/wiggle";
import "../see-it-work/motion/setup"; // registers ScrollToPlugin

const RIDE_SECONDS = 1.6;
const TAKE_OVER = ["wheel", "touchmove", "keydown"] as const;

const arrive = () => {
  // Keyboard users go on from the top of the page, not from the footer.
  document.querySelector<HTMLElement>('[data-nav] a[href="#top"]')?.focus({ preventScroll: true });
  window.dispatchEvent(new Event(BACK_TO_TOP));
};

const ride = () => {
  if (prefersReducedMotion()) {
    window.scrollTo(0, 0);
    arrive();
    return;
  }
  // GSAP's own autoKill takes Lenis for a visitor who scrolls, so the visitor's input is watched here.
  const taken = new AbortController();
  const { signal } = taken;
  const trip = gsap.to(window, {
    scrollTo: { y: 0, autoKill: false },
    duration: RIDE_SECONDS,
    ease: "expo.inOut",
    onComplete: () => {
      taken.abort();
      arrive();
    },
  });
  const stop = () => {
    taken.abort();
    trip.kill();
  };
  TAKE_OVER.forEach((name) => window.addEventListener(name, stop, { signal, capture: true, passive: true }));
};

export const BackToTop = () => (
  <button type="button" className="footer-top" onClick={ride}>
    Back to top{" "}
    <span aria-hidden="true" className="footer-arrow">
      ↑
    </span>
  </button>
);
