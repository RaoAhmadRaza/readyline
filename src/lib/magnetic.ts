import { EASE, gsap } from "./motion";

/** Pulls a button toward the pointer by up to `data-magnetic` px, then springs it back. */
export function bindMagnetic(button: HTMLElement, signal: AbortSignal, isEnabled: () => boolean = () => true) {
  const { clamp } = gsap.utils;
  const reach = Number(button.dataset.magnetic);
  button.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      if (!isEnabled()) return;
      const box = button.getBoundingClientRect();
      gsap.to(button, {
        x: clamp(-reach, reach, (clientX - box.left - box.width / 2) * 0.2),
        y: clamp(-reach, reach, (clientY - box.top - box.height / 2) * 0.3),
        duration: 0.3,
        ease: EASE.soft,
        overwrite: "auto",
      });
    },
    { signal, passive: true },
  );
  button.addEventListener("pointerleave", () => void gsap.to(button, { x: 0, y: 0, duration: 0.8, ease: EASE.spring, overwrite: "auto" }), { signal });
}
