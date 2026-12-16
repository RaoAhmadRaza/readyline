import { EASE, gsap } from "@/lib/motion";
import { pick } from "./setup";

const FOLLOW = { duration: 0.6, ease: "power3" };
const TILT = 2.5;
const CLOUD_REACH = 10;
const MAGNET = 10;

/** Mouse and trackpad only. Every listener dies with `signal`. */
export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  const { clamp } = gsap.utils;
  const tilt = root.querySelector<HTMLElement>("[data-tilt]")!;
  const clouds = pick(root, "[data-clouds]");
  const moves = {
    tiltX: gsap.quickTo(tilt, "rotationX", FOLLOW),
    tiltY: gsap.quickTo(tilt, "rotationY", FOLLOW),
    cloudX: gsap.quickTo(clouds, "x", FOLLOW),
    cloudY: gsap.quickTo(clouds, "y", FOLLOW),
  };

  const lean = (x: number, y: number) => {
    moves.tiltY(x * TILT);
    moves.tiltX(-y * TILT);
    moves.cloudX(x * CLOUD_REACH);
    moves.cloudY(y * CLOUD_REACH);
  };
  root.addEventListener(
    "pointermove",
    ({ clientX, clientY, buttons }) => {
      if (buttons) return; // hold still while something is being dragged
      lean((clientX / window.innerWidth) * 2 - 1, (clientY / window.innerHeight) * 2 - 1);
    },
    { signal, passive: true },
  );
  root.addEventListener("pointerleave", () => lean(0, 0), { signal });

  pick(root, "[data-magnetic]").forEach((button) => {
    button.addEventListener(
      "pointermove",
      ({ clientX, clientY }) => {
        const box = button.getBoundingClientRect();
        gsap.to(button, {
          x: clamp(-MAGNET, MAGNET, (clientX - box.left - box.width / 2) * 0.2),
          y: clamp(-MAGNET, MAGNET, (clientY - box.top - box.height / 2) * 0.3),
          duration: 0.3,
          ease: EASE.soft,
          overwrite: "auto",
        });
      },
      { signal, passive: true },
    );
    button.addEventListener("pointerleave", () => void gsap.to(button, { x: 0, y: 0, duration: 0.8, ease: EASE.spring, overwrite: "auto" }), { signal });
  });
}

const SWIPE_DISTANCE = 48;

/** Phones: the card follows a sideways finger a little, then moves one step. */
export function bindSwipe(root: HTMLElement, onSwipe: (by: 1 | -1) => void, signal: AbortSignal) {
  const card = root.querySelector<HTMLElement>("[data-card]")!;
  const body = root.querySelector<HTMLElement>("[data-swipe]")!;
  let startX: number | undefined;

  const release = (event: PointerEvent) => {
    if (startX === undefined) return;
    const moved = event.clientX - startX;
    startX = undefined;
    gsap.to(body, { x: 0, duration: 0.6, ease: EASE.out, clearProps: "transform" });
    if (event.type === "pointerup" && Math.abs(moved) > SWIPE_DISTANCE) onSwipe(moved < 0 ? 1 : -1);
  };

  card.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "mouse" || (event.target as Element).closest("[role='slider']")) return;
      startX = event.clientX;
    },
    { signal },
  );
  // `touch-action: pan-y` hands sideways moves to us; an up or down scroll ends in pointercancel.
  card.addEventListener("pointermove", ({ clientX }) => startX !== undefined && gsap.set(body, { x: (clientX - startX) * 0.35 }), { signal, passive: true });
  card.addEventListener("pointerup", release, { signal });
  card.addEventListener("pointercancel", release, { signal });
}
