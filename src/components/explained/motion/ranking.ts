import { gsap } from "@/lib/motion";

const GLYPHS = [..."0123456789-"];

/**
 * React renders the finished value. GSAP only plays with the digits on the way, and always ends
 * by writing `data-lcd-text`, so an interrupted run can never leave a wrong number.
 */
const playDigits = (lcd: HTMLElement, duration: number, frame: (progress: number) => string) => {
  const cells = gsap.utils.toArray<HTMLElement>(lcd.querySelectorAll("[data-lcd-cells] i"));
  const write = (text: string) =>
    cells.forEach((cell, i) => {
      cell.textContent = text[i];
    });
  gsap.killTweensOf(lcd);
  const motion = gsap.to(lcd, {
    duration,
    ease: "none",
    onUpdate: () => write(frame(motion.progress())),
    onComplete: () => write(lcd.dataset.lcdText!),
  });
  return motion;
};

const randomText = () => Array.from({ length: 3 }, () => gsap.utils.random(GLYPHS)).join("");
const scramble = (lcd: HTMLElement) => playDigits(lcd, 0.25, randomText);

/** Counts from 0 down to the loss, then blinks twice like a real segment display. */
export const countLoss = (lcd: HTMLElement) => {
  const target = Number.parseInt(lcd.dataset.lcdText!.replace(/\D/g, ""), 10);
  const isPoints = lcd.dataset.lcdText!.includes("-");
  const cells = lcd.querySelector("[data-lcd-cells]");
  const text = (value: number) => (isPoints ? `-${value}` : `${value}%`).padStart(3, "!");
  gsap.set(lcd, { clearProps: "opacity" });
  return gsap
    .timeline()
    .add(playDigits(lcd, 0.45, (progress) => text(Math.round(target * progress))))
    .fromTo(cells, { opacity: 1 }, { keyframes: { opacity: [1, 0.2, 1, 0.2, 1] }, duration: 0.25, ease: "none", immediateRender: false }, 0.2);
};

/**
 * React has already put the rows in their new order. Slide each from where it was.
 * Worked out from row heights, because GSAP's Flip cannot measure inside a 3D-tilted parent.
 */
export function reorderRows(root: HTMLElement, before: string[]) {
  const rows = gsap.utils.toArray<HTMLElement>(root.querySelectorAll("[data-row]"));
  const height = rows[0].offsetHeight;
  rows.forEach((row, i) => {
    const from = (before.indexOf(row.dataset.row!) - i) * height + Number(gsap.getProperty(row, "y"));
    gsap.fromTo(row, { y: from }, { y: 0, duration: 0.7, ease: "power3.inOut", delay: i * 0.04, overwrite: true, clearProps: "transform" });
    scramble(row.querySelector<HTMLElement>("[data-lcd-text]")!);
  });

  // The marker dips out to meet the new top row on its way up.
  gsap.fromTo(
    root.querySelector("[data-dot]"),
    { x: 0, y: 0, scale: 1, opacity: 1 },
    { keyframes: { x: [0, -16, 0], y: [0, height * 0.75, 0], easeEach: "sine.inOut" }, duration: 0.7, overwrite: true, clearProps: "transform,opacity" },
  );
}
