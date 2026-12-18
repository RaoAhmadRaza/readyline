import { bindMagnetic } from "@/lib/magnetic";
import { gsap } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";

const FOLLOW = { duration: 0.6, ease: "power3" };
const TABLE_REACH = 2;

/** Mouse and trackpad only: each layer follows the pointer by its own reach, in px. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  const layers = pick(root, "[data-drift], [data-table-drift]").map((layer) => ({
    reach: Number(layer.dataset.drift ?? TABLE_REACH),
    x: gsap.quickTo(layer, "x", FOLLOW),
    y: gsap.quickTo(layer, "y", FOLLOW),
  }));
  const follow = (x: number, y: number) =>
    layers.forEach((layer) => {
      layer.x(x * layer.reach);
      layer.y(y * layer.reach);
    });
  root.addEventListener("pointermove", ({ clientX, clientY }) => follow((clientX / window.innerWidth) * 2 - 1, (clientY / window.innerHeight) * 2 - 1), { signal, passive: true });
  root.addEventListener("pointerleave", () => follow(0, 0), { signal });

  pick(root, "[data-magnetic]").forEach((button) => bindMagnetic(button, signal));
}
