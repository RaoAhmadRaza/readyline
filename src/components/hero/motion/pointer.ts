import { EASE, gsap } from "@/lib/motion";
import { typeLines } from "./cards";

const FAN_ORDER = ["question", "code", "switch", "reviews", "timer"];
const FOLLOW = { duration: 0.6, ease: "power3" };

/** Pointer-driven motion for mouse and trackpad only. Every listener dies with `signal`. */
export function bindPointer(root: HTMLElement, hero: HTMLElement, signal: AbortSignal) {
  const $ = gsap.utils.selector(root);
  const { clamp } = gsap.utils;
  const isSettled = () => root.hasAttribute("data-intro-done");

  // Parallax, switch tilt and lamp glow
  const layers = $("[data-parallax]").map((layer) => ({
    depth: Number(layer.dataset.parallax),
    x: gsap.quickTo(layer, "x", FOLLOW),
    y: gsap.quickTo(layer, "y", FOLLOW),
  }));
  const tilt = root.querySelector<HTMLElement>("[data-tilt]")!;
  const tiltX = gsap.quickTo(tilt, "rotationX", FOLLOW);
  const tiltY = gsap.quickTo(tilt, "rotationY", FOLLOW);
  const shadowX = gsap.quickTo($("[data-shadow]"), "x", FOLLOW);
  // quickTo cannot drive the "scale" shorthand
  const lampScales = ["scaleX", "scaleY"].map((axis) => gsap.quickTo($("[data-near]"), axis, FOLLOW));

  hero.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      const x = (clientX / window.innerWidth) * 2 - 1;
      const y = (clientY / window.innerHeight) * 2 - 1;
      layers.forEach((layer) => {
        layer.x(x * layer.depth);
        layer.y(y * layer.depth);
      });

      const box = tilt.getBoundingClientRect();
      const dx = (clientX - box.left - box.width / 2) / window.innerWidth;
      const dy = (clientY - box.top - box.height / 2) / window.innerHeight;
      const side = clamp(-1, 1, dx * 2);
      tiltY(side * 7);
      tiltX(clamp(-1, 1, dy * 2) * -5);
      shadowX(side * -10);
      const glow = 1 + 0.12 * clamp(0, 1, 1 - Math.hypot(dx, dy) * 3);
      lampScales.forEach((scaleTo) => scaleTo(glow));
    },
    { signal, passive: true },
  );

  // Magnetic buttons
  $("[data-magnetic]").forEach((button: HTMLElement) => {
    const reach = Number(button.dataset.magnetic);
    button.addEventListener(
      "pointermove",
      ({ clientX, clientY }) => {
        if (!isSettled()) return;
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
  });

  // Fan cards: the hovered one straightens and lifts, its neighbours make room
  const cards = FAN_ORDER.map((name) => root.querySelector<HTMLElement>(`[data-slot="${name}"] [data-card]`)!);
  // Always pose all five, so moving straight from one card to the next leaves nothing raised.
  const pose = (hovered: number | null) => {
    if (!isSettled()) return;
    cards.forEach((card, i) => {
      const offset = hovered === null ? 0 : i - hovered;
      const isHovered = i === hovered;
      const rest = Number.parseFloat(getComputedStyle(card).getPropertyValue("--r")) || 0;
      gsap.to(card, {
        x: Math.abs(offset) === 1 ? offset * 12 : 0,
        y: isHovered ? -14 : 0,
        scale: isHovered ? 1.04 : 1,
        rotation: isHovered ? 0 : rest,
        duration: hovered === null ? 0.9 : 0.45,
        ease: hovered === null ? EASE.spring : isHovered ? EASE.pop : EASE.soft,
        overwrite: true,
        ...(hovered === null && { clearProps: "transform" }),
      });
    });
  };
  cards.forEach((card, i) => {
    const slot = card.closest<HTMLElement>("[data-slot]")!;
    if (slot.dataset.slot === "switch") return;
    slot.addEventListener("pointerenter", () => pose(i), { signal });
    slot.addEventListener("pointerleave", () => pose(null), { signal });
  });

  let typing: gsap.core.Timeline | undefined;
  root.querySelector('[data-slot="code"]')!.addEventListener(
    "pointerenter",
    () => {
      if (!isSettled()) return;
      typing?.progress(1);
      typing = typeLines($("[data-code-line]").slice(-1), 0.4);
    },
    { signal },
  );
}
