import { gsap } from "@/lib/motion";
import { createLean } from "../../hero/motion/pointer";
import { pick } from "../../see-it-work/motion/setup";

const FOLLOW = { duration: 0.6, ease: "power3" };
const SWITCH_TILT = 6;
/** How far each layer follows the pointer, in px. */
const LAYERS = { "rules-clouds": 12, "switch-parallax": 8, "rules-text": 2 };

/** Mouse and trackpad only. The listener dies with `signal`. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  const lean = createLean(root, SWITCH_TILT);
  const layers = Object.entries(LAYERS).map(([name, reach]) => {
    const targets = pick(root, `[data-${name}]`);
    return { reach, x: gsap.quickTo(targets, "x", FOLLOW), y: gsap.quickTo(targets, "y", FOLLOW) };
  });

  root.addEventListener(
    "pointermove",
    ({ clientX, clientY, buttons }) => {
      if (buttons) return; // hold still while the lever is dragged
      const x = (clientX / window.innerWidth) * 2 - 1;
      const y = (clientY / window.innerHeight) * 2 - 1;
      layers.forEach((layer) => {
        layer.x(x * layer.reach);
        layer.y(y * layer.reach);
      });
      lean(clientX, clientY);
    },
    { signal, passive: true },
  );
}
