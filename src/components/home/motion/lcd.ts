import { gsap } from "@/lib/motion";
import { homeDemo } from "@/data/homeDemo";
import { digitsOf } from "../../hero/lcdMotion";
import { writeReadout } from "../../see-it-work/motion/enter";

const inkOf = (box: Element) => box.querySelector("[data-lcd-ink]");

export const writeLcd = (box: Element, count: number) => writeReadout(box, `${String(Math.round(count)).padStart(3, "0")}/${homeDemo.total}`);

/** Counts from whatever the display shows now, so a second change can interrupt the first. */
export const rollLcd = (box: Element, to: number, duration: number) => {
  const from = Number(digitsOf(box).slice(0, 3).map((digit) => digit.textContent).join(""));
  return gsap.to(box, {
    duration,
    ease: "steps(20)",
    overwrite: true,
    onUpdate() {
      writeLcd(box, from + (to - from) * this.ratio);
    },
  });
};

export const flickerLcd = (box: Element) =>
  gsap.fromTo(inkOf(box), { opacity: 1 }, { keyframes: { opacity: [1, 0.2, 1, 0.3, 1] }, duration: 0.3, ease: "none", overwrite: true, clearProps: "opacity" });
