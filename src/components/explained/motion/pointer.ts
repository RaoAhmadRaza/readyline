import { bindMagnetic } from "@/lib/magnetic";
import { gsap } from "@/lib/motion";

const FOLLOW = { duration: 0.6, ease: "power3" };
const TILT = 4; // degrees
const CLOUD_REACH = 10; // px

/** Phones lean toward the cursor, their shadows away from it. Mouse and trackpad only. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  const { clamp } = gsap.utils;
  const cloudsX = gsap.quickTo(root.querySelector("[data-explained-clouds]"), "x", FOLLOW);
  const cloudsY = gsap.quickTo(root.querySelector("[data-explained-clouds]"), "y", FOLLOW);

  const phones = [...root.querySelectorAll<HTMLElement>("[data-phone-box]")].map((box) => ({
    box,
    side: box.dataset.phoneBox === "question" ? 1 : -1,
    tiltX: gsap.quickTo(box.querySelector("[data-phone-tilt]"), "rotationX", FOLLOW),
    tiltY: gsap.quickTo(box.querySelector("[data-phone-tilt]"), "rotationY", FOLLOW),
    shadowX: gsap.quickTo(box.querySelector("[data-phone-shadow]"), "x", FOLLOW),
  }));

  root.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      cloudsX(((clientX / window.innerWidth) * 2 - 1) * CLOUD_REACH);
      cloudsY(((clientY / window.innerHeight) * 2 - 1) * CLOUD_REACH);
      phones.forEach(({ box, side, tiltX, tiltY, shadowX }) => {
        const rect = box.getBoundingClientRect();
        const dx = clamp(-1, 1, ((clientX - rect.left - rect.width / 2) / window.innerWidth) * 2);
        const dy = clamp(-1, 1, ((clientY - rect.top - rect.height / 2) / window.innerHeight) * 2);
        tiltY(dx * TILT * side);
        tiltX(-dy * TILT * side);
        shadowX(dx * -14);
      });
    },
    { signal, passive: true },
  );

  root.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((button) => bindMagnetic(button, signal));
}
