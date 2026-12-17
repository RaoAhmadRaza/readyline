import { gsap } from "@/lib/motion";

const FOLLOW = { duration: 0.6, ease: "power3" };
const TILT_DEGREES = 2;
const SHADOW_REACH = 14;

/** The panel leans toward the cursor and its shadow moves the other way. Returns the clean-up. */
export function bindTilt(root: HTMLElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const tilt = root.querySelector("[data-panel-tilt]");
  const shadow = root.querySelector("[data-panel-shadow]");
  gsap.set(tilt, { transformPerspective: 1800 });
  const turnX = gsap.quickTo(tilt, "rotationX", FOLLOW);
  const turnY = gsap.quickTo(tilt, "rotationY", FOLLOW);
  const shadowX = gsap.quickTo(shadow, "x", FOLLOW);
  const shadowY = gsap.quickTo(shadow, "y", FOLLOW);

  const lean = (x: number, y: number) => {
    turnY(x * TILT_DEGREES);
    turnX(-y * TILT_DEGREES);
    shadowX(-x * SHADOW_REACH);
    shadowY(-y * SHADOW_REACH);
  };
  root.addEventListener("pointermove", ({ clientX, clientY }) => lean((clientX / window.innerWidth) * 2 - 1, (clientY / window.innerHeight) * 2 - 1), { signal, passive: true });
  root.addEventListener("pointerleave", () => lean(0, 0), { signal });
  return () => listeners.abort();
}
