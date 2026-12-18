import { EASE, gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { pick } from "../../see-it-work/motion/setup";

const DECK = [-8, 4, -3, 7]; // degrees each card lies at in the pile
const LAND = "back.out(2.6)"; // turns about 1.5 degrees too far, then rests
export const OPEN_SECONDS = 0.8;
const UNMARKED = { backgroundSize: "0% 30%" };
const MARKED = { backgroundSize: "100% 30%", duration: 0.5, ease: "power2.out" };

/** The badge pops and the marker sweeps, once the card that starts at `at` has nearly landed. */
const wake = (tl: gsap.core.Timeline, card: HTMLElement, at: number) =>
  tl
    .from(card.querySelector("[data-badge]"), { scale: 0, rotation: -90, duration: 0.5, ease: EASE.pop, clearProps: "transform" }, at + 0.2)
    .fromTo(card.querySelector("[data-key]"), UNMARKED, { ...MARKED, clearProps: "backgroundSize" }, at + 0.4);

const dealOf = (card: HTMLElement) => card.querySelector<HTMLElement>("[data-deal]")!;

/** The first four lie in a pile at the middle of the grid, then fly to their cells. */
export function dealCards(grid: HTMLElement, trigger: Element, start: string, delay: number) {
  const cards = pick(grid, "[data-cell]");
  const tl = gsap.timeline({ scrollTrigger: { trigger, start, once: true, invalidateOnRefresh: true } });
  cards.forEach((card, i) => {
    const at = delay + i * 0.1;
    const toCentre = {
      x: () => (grid.offsetWidth - card.offsetWidth) / 2 - card.offsetLeft,
      y: () => (grid.offsetHeight - card.offsetHeight) / 2 - card.offsetTop,
    };
    tl.from(dealOf(card), { ...toCentre, scale: 0.85, duration: 0.9, ease: EASE.out, clearProps: "transform" }, at);
    tl.from(dealOf(card), { rotation: DECK[i], duration: 0.9, ease: LAND, clearProps: "transform" }, at);
    wake(tl, card, at);
  });
}

/** In one column a pile would cover several screens, so each card rises as it comes into view. */
export function riseCards(grid: HTMLElement) {
  pick(grid, "[data-cell]").forEach((card) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 85%", once: true } });
    tl.from(dealOf(card), { opacity: 0, y: 40, duration: 0.7, ease: EASE.out, clearProps: "opacity,transform" });
    wake(tl, card, 0);
  });
}

/** The search found these answers: draws their marker again. */
export function sweepMarkers(root: HTMLElement, indexes: number[]) {
  if (prefersReducedMotion()) return;
  indexes.forEach((index) => {
    const key = root.querySelector(`[data-index="${index}"] [data-key]`);
    gsap.fromTo(key, UNMARKED, { ...MARKED, overwrite: true, clearProps: "backgroundSize" });
  });
}

/** Opens or closes the second set of cards from wherever it is now. React has already changed the state. */
export function toggleMore(more: HTMLElement, isOpen: boolean) {
  // Everything below has moved. `true` waits for scrolling to stop; a refresh cuts a smooth scroll short.
  const refresh = () => ScrollTrigger.refresh(true);
  if (prefersReducedMotion()) return refresh();

  const full = (more.firstElementChild as HTMLElement).offsetHeight;
  const now = gsap.isTweening(more) ? more.offsetHeight : isOpen ? 0 : full;
  const cards = pick(more, "[data-cell]");
  const deals = cards.map(dealOf);
  gsap.killTweensOf([more, ...deals, ...pick(more, "[data-badge], [data-key]")]);
  gsap.set(pick(more, "[data-badge], [data-key]"), { clearProps: "transform,backgroundSize" });

  // The clip keeps cards that are still arriving off the button, and leaves room for tilts and shadows.
  gsap.set(more, { visibility: "visible", clipPath: "inset(-60px -60px 0px -60px)" });
  const tl = gsap.timeline({ onComplete: refresh });
  tl.fromTo(more, { height: now }, { height: isOpen ? full : 0, duration: isOpen ? OPEN_SECONDS : 0.5, ease: "power3.inOut", clearProps: "height,visibility,clipPath" }, 0);
  if (!isOpen) {
    tl.to(deals, { opacity: 0, y: 60, duration: 0.3, ease: "power2.in", clearProps: "opacity,transform" }, 0);
    return;
  }
  cards.forEach((card, i) => {
    const at = 0.15 + i * 0.08;
    tl.fromTo(dealOf(card), { opacity: 0, y: 160, rotation: DECK[i] }, { opacity: 1, y: 0, rotation: 0, duration: 0.9, ease: EASE.out, clearProps: "opacity,transform" }, at);
    wake(tl, card, at);
  });
}
