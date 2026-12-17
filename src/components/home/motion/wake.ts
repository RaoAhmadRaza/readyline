import { gsap } from "@/lib/motion";
import { homeDemo } from "@/data/homeDemo";
import { flickerLcd, rollLcd, writeLcd } from "./lcd";

const WAKE_SECONDS = 1.6; // the slowest card entrance, including its stagger

const lcdOf = (cell: Element) => cell.querySelector("[data-lcd-box]");
const percentOf = (cell: Element) => cell.querySelector("[data-percent]");

/** Asleep: dots, squares and pill are empty and the numbers read zero. The stylesheet draws that state. */
export function sleep(cell: HTMLElement) {
  cell.setAttribute("data-asleep", "");
  const [lcd, percent] = [lcdOf(cell), percentOf(cell)];
  if (lcd) writeLcd(lcd, 0);
  if (percent) percent.textContent = "0";
}

/** The card's own entrance. Plays once: waking a card that is awake does nothing. */
export function wake(cell: HTMLElement) {
  if (!cell.hasAttribute("data-asleep")) return;
  cell.removeAttribute("data-asleep");
  cell.setAttribute("data-waking", ""); // turns the staggered delays on
  gsap.delayedCall(WAKE_SECONDS, () => cell.removeAttribute("data-waking"));

  const [lcd, percent] = [lcdOf(cell), percentOf(cell)];
  if (lcd) {
    flickerLcd(lcd);
    rollLcd(lcd, Number((lcd as HTMLElement).dataset.count), 0.9).delay(0.25);
  }
  if (percent) gsap.fromTo(percent, { textContent: 0 }, { textContent: homeDemo.weak.pct, snap: { textContent: 1 }, duration: 0.8, ease: "power2.out" });
}

/** Puts back what React rendered, for when the motion is torn down. */
export function settle(cell: HTMLElement) {
  cell.removeAttribute("data-asleep");
  cell.removeAttribute("data-waking");
  const [lcd, percent] = [lcdOf(cell), percentOf(cell)];
  if (lcd) writeLcd(lcd, Number((lcd as HTMLElement).dataset.count));
  if (percent) percent.textContent = String(homeDemo.weak.pct);
}
