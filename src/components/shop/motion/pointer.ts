import { bindMagnetic } from "@/lib/magnetic";
import { gsap } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";

const FOLLOW = { duration: 0.5, ease: "power3" };
const TILT_DEGREES = 6;

/** Each cover is a layered poster: it leans toward the cursor, its layers slide by depth and a soft light follows. */
const bindPoster = (card: HTMLElement, signal: AbortSignal) => {
  const cover = card.querySelector<HTMLElement>("[data-cover]")!;
  const to = (target: gsap.TweenTarget, property: string) => gsap.quickTo(target, property, FOLLOW);
  gsap.set(cover, { transformPerspective: 900 });
  const turnX = to(cover, "rotationX");
  const turnY = to(cover, "rotationY");
  const layers = pick(cover, "[data-depth]").map((layer) => ({ depth: Number(layer.dataset.depth), x: to(layer, "x"), y: to(layer, "y") }));
  const [sheen] = pick(cover, ".shop-sheen");
  const sheenX = to(sheen, "xPercent");
  const sheenY = to(sheen, "yPercent");

  const lean = (x: number, y: number) => {
    turnY(x * TILT_DEGREES);
    turnX(-y * TILT_DEGREES);
    layers.forEach((layer) => {
      layer.x(x * layer.depth);
      layer.y(y * layer.depth);
    });
    sheenX(x * 50);
    sheenY(y * 50);
  };

  const onMove = ({ clientX, clientY }: PointerEvent) => {
    const { clamp } = gsap.utils;
    const box = card.getBoundingClientRect();
    const coverBox = cover.getBoundingClientRect();
    lean(clamp(-1, 1, ((clientX - box.left) / box.width) * 2 - 1), clamp(-1, 1, ((clientY - coverBox.top) / coverBox.height) * 2 - 1));
  };
  card.addEventListener("pointermove", onMove, { signal, passive: true });
  card.addEventListener("pointerleave", () => lean(0, 0), { signal });
};

export function bindPointer(root: HTMLElement, signal: AbortSignal) {
  pick(root, ".shop-card").forEach((card) => bindPoster(card, signal));
  pick(root, "[data-magnetic]").forEach((button) => bindMagnetic(button, signal));
}
