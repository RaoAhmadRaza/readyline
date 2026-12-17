import { prefersReducedMotion } from "@/lib/motion";
import type { Look } from "../mockDemo";

const FRAMES = [
  { transform: "perspective(400px) rotateY(0)", easing: "ease-in" },
  { transform: "perspective(400px) rotateY(90deg)", offset: 0.5 },
  { transform: "perspective(400px) rotateY(-90deg)", offset: 0.5, easing: "ease-out" },
  { transform: "perspective(400px) rotateY(0)" },
];
const FLIP_MS = 320; // the colours change half way: --swap in grid.css

const FILLS: Look[] = ["blank", "answered"];
const RESULTS: Look[] = ["correct", "wrong"];

/** Blank and answered fill or empty instead, and the results wave is CSS because each square waits its turn. */
export const isFlip = (from: Look, to: Look) => from !== to && !RESULTS.includes(to) && !(FILLS.includes(from) && FILLS.includes(to));

export const flip = (face: Element) => {
  if (!prefersReducedMotion()) face.animate(FRAMES, FLIP_MS);
};
