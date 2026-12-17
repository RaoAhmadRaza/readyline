import { bindMagnetic } from "@/lib/magnetic";
import { gsap } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";

const TILT = 3;

/** Mouse and trackpad only: each card leans toward the pointer, and the button follows it. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  // Cards only react once the story has landed, or when there is no story.
  const isFree = () => !root.hasAttribute("data-story") || root.hasAttribute("data-settled");

  pick(root, "[data-cell]").forEach((cell) => {
    const card = cell.querySelector("[data-tilt]");
    const follow = { duration: 0.5, ease: "power3" };
    const tiltX = gsap.quickTo(card, "rotationX", follow);
    const tiltY = gsap.quickTo(card, "rotationY", follow);
    cell.addEventListener(
      "pointermove",
      ({ clientX, clientY }) => {
        if (!isFree()) return;
        const box = cell.getBoundingClientRect();
        tiltY(gsap.utils.clamp(-1, 1, ((clientX - box.left) / box.width) * 2 - 1) * TILT);
        tiltX(gsap.utils.clamp(-1, 1, ((clientY - box.top) / box.height) * 2 - 1) * -TILT);
      },
      { signal, passive: true },
    );
    cell.addEventListener(
      "pointerleave",
      () => {
        tiltX(0);
        tiltY(0);
      },
      { signal },
    );
  });
  pick(root, "[data-magnetic]").forEach((button) => bindMagnetic(button, signal, isFree));
}
