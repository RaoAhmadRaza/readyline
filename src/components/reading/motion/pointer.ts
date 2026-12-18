import { gsap } from "@/lib/motion";

const TILT = 3;

/** Mouse and trackpad only: card tilt and the bright spot on the editor's border. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  const { clamp } = gsap.utils;
  const follow = { duration: 0.6, ease: "power3" };
  const tilt = root.querySelector<HTMLElement>("[data-tilt]")!;
  const tiltX = gsap.quickTo(tilt, "rotationX", follow);
  const tiltY = gsap.quickTo(tilt, "rotationY", follow);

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
