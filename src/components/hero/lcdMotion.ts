import { gsap } from "@/lib/motion";

const inkOf = (root: Element) => root.querySelector<HTMLElement>("[data-lcd-ink]");
export const digitsOf = (root: Element) => gsap.utils.toArray<HTMLElement>(inkOf(root)?.querySelectorAll("span") ?? []);

/** "!" is DSEG7's full-width blank. */
export const FAILED_RULES = "!3/4!";

export const writeLcd = (root: Element, text: string) => {
  const chars = text.replace("/", "");
  digitsOf(root).forEach((digit, i) => {
    digit.textContent = chars[i];
  });
};

/** Counts the left number to the score in `text`, stepping like a real display. */
export const countLcd = (root: Element, text: string, from?: number) => {
  const [score, total] = text.split("/");
  const shown = Number(digitsOf(root).slice(0, 2).map((d) => d.textContent).join(""));
  const counter = { value: from ?? (Number.isNaN(shown) ? 0 : shown) };
  const render = () => writeLcd(root, `${String(Math.round(counter.value)).padStart(2, "0")}/${total}`);
  if (from !== undefined) render();
  return gsap.to(counter, { value: Number(score), duration: 0.8, ease: "steps(24)", snap: { value: 1 }, onUpdate: render });
};
