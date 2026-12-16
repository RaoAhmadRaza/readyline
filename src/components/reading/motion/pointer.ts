import { gsap } from "@/lib/motion";

const TILT = 3;
const DRIFT = 10;

/** Mouse and trackpad only: card tilt, cloud drift and the bright spot on the editor's border. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  const { clamp } = gsap.utils;
  const $ = gsap.utils.selector(root);
  const follow = { duration: 0.6, ease: "power3" };
  const tilt = root.querySelector<HTMLElement>("[data-tilt]")!;
  const tiltX = gsap.quickTo(tilt, "rotationX", follow);
  const tiltY = gsap.quickTo(tilt, "rotationY", follow);
  const driftX = gsap.quickTo($("[data-drift]"), "x", follow);
  const driftY = gsap.quickTo($("[data-drift]"), "y", follow);

  const border = root.querySelector<HTMLElement>("[data-spotlight]")!;
  const spot = border.firstElementChild!;
  const spotX = gsap.quickTo(spot, "x", { duration: 0.4, ease: "power3" });
  const spotY = gsap.quickTo(spot, "y", { duration: 0.4, ease: "power3" });

  root.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      const box = border.getBoundingClientRect();
      const x = clamp(-1, 1, ((clientX - box.left) / box.width) * 2 - 1);
      const y = clamp(-1, 1, ((clientY - box.top) / box.height) * 2 - 1);
      tiltY(x * TILT);
      tiltX(y * -TILT);
      driftX((clientX / window.innerWidth - 0.5) * 2 * DRIFT);
      driftY((clientY / window.innerHeight - 0.5) * 2 * DRIFT);
      spotX(clientX - box.left);
      spotY(clientY - box.top);
      border.setAttribute("data-on", "");
    },
    { signal, passive: true },
  );
  root.addEventListener(
    "pointerleave",
    () => {
      tiltX(0);
      tiltY(0);
      border.removeAttribute("data-on");
    },
    { signal },
  );
}
