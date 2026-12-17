import { gsap } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";
import { flip } from "./flip";

const PLAY_SECONDS = 1.8;

/**
 * "Exam in progress": the squares fill in number order, with the scroll on desktop and by themselves on
 * smaller screens. React already renders the final grid; `data-pending` only makes a square look blank.
 */
export function createWave(root: HTMLElement, isScrubbed: boolean, onFilled: () => void) {
  const slot = root.querySelector("[data-slot]");
  const squares = pick(root, "[data-square]");
  let shown = squares.length;

  const fill = (count: number) => {
    squares.slice(Math.min(shown, count), Math.max(shown, count)).forEach((square) => {
      square.toggleAttribute("data-pending", count < shown);
      if (square.dataset.look === "flagged") flip(square.firstElementChild!);
    });
    shown = count;
    root.toggleAttribute("data-filling", count < squares.length);
  };

  const wave = { count: 0 };
  fill(0);
  const tween = gsap.to(wave, {
    count: squares.length,
    duration: PLAY_SECONDS,
    ease: "none",
    onUpdate: () => fill(Math.round(wave.count)),
    onComplete: onFilled,
    scrollTrigger: isScrubbed ? { trigger: slot, start: "top 85%", end: "clamp(center center)", scrub: 0.6 } : { trigger: slot, start: "top 65%", once: true },
  });

  const clear = () => {
    tween.scrollTrigger?.kill();
    tween.kill();
    fill(squares.length);
  };
  const settle = () => {
    clear();
    onFilled();
  };
  return { clear, settle };
}
