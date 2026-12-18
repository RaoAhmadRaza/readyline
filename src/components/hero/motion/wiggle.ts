import { gsap } from "@/lib/motion";

/** Sent by the footer once "Back to top" has arrived. */
export const BACK_TO_TOP = "readyline:back-to-top";

/** The lever rocks once to greet a visitor who comes back up. Returns the clean-up. */
export function wiggleOnReturn(root: HTMLElement) {
  const wiggle = gsap.fromTo(
    root.querySelector("[data-lever-offset]"),
    { rotation: 0 },
    { keyframes: { rotation: [0, 14, -5, 7, 0], easeEach: "sine.inOut" }, duration: 0.9, ease: "none", paused: true, immediateRender: false },
  );
  const play = () => void wiggle.restart();
  window.addEventListener(BACK_TO_TOP, play);
  return () => window.removeEventListener(BACK_TO_TOP, play);
}
