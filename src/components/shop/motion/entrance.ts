import { EASE, gsap, SplitText } from "@/lib/motion";
import { typeIn } from "../../see-it-work/motion/enter";
import { pick } from "../../see-it-work/motion/setup";

type Timeline = gsap.core.Timeline;

const CARDS_AT = 0.4;
const CARD_STAGGER = 0.12;
const CLEAR = { clearProps: "transform,opacity" };

const enterHeader = (tl: Timeline, root: HTMLElement) => {
  const find = (name: string) => pick(root, `[data-${name}]`);
  const title = SplitText.create(find("split"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
  const subline = SplitText.create(find("subline"), { type: "words", aria: "none" });
  typeIn(tl, find("eyebrow"), 0, 0.5);
  tl.from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.015 }, 0.1)
    .from(subline.words, { opacity: 0, y: 14, duration: 0.5, ease: EASE.soft, stagger: 0.03 }, 0.5)
    .from(find("pop"), { opacity: 0, scale: 0.85, duration: 0.5, ease: EASE.pop, stagger: 0.05, ...CLEAR }, 0.6)
    .fromTo(find("underline-path"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, 0.75)
    .call(
      () => {
        title.revert();
        subline.revert();
      },
      undefined,
      1.8,
    );
};

const enterCover = (tl: Timeline, cell: HTMLElement, at: number) => {
  const entering = (name: string) => pick(cell, `[data-enter='${name}']`);
  const add = (targets: HTMLElement[], vars: gsap.TweenVars, delay = 0) => targets.length > 0 && tl.from(targets, { ...CLEAR, ...vars }, at + delay);
  add(entering("left"), { xPercent: -130, duration: 0.8, ease: EASE.out });
  add(entering("bottom"), { yPercent: 130, duration: 0.8, ease: "back.out(1.5)" }, 0.12);
  add(entering("pop"), { scale: 0, duration: 0.5, ease: EASE.pop }, 0.3);
  add(entering("grow"), { scale: 0.6, opacity: 0, duration: 0.7, ease: EASE.pop });
  add(pick(cell, "[data-drop]"), { y: "-=160", opacity: 0, duration: 0.8, ease: "bounce.out" }, 0.25);
  add(pick(cell, "[data-badge]"), { scale: 1.7, rotation: 24, opacity: 0, duration: 0.8, ease: EASE.spring }, 0.35);
};

const enterText = (tl: Timeline, cell: HTMLElement, at: number) => {
  const strokes = pick<SVGPathElement>(cell, "[data-stroke]");
  if (strokes.length > 0) {
    tl.from(strokes, { drawSVG: 0, duration: 0.5, ease: "power2.inOut", stagger: { amount: 0.3 }, clearProps: "strokeDasharray,strokeDashoffset" }, at + 0.5);
    tl.from(pick(cell, "[data-inside-label]"), { opacity: 0, duration: 0.4, stagger: 0.05, clearProps: "opacity" }, at + 0.55);
  }
  pick(cell, "[data-price]").forEach((price) => {
    const text = price.textContent!;
    const counter = { value: 0 };
    const write = () => {
      price.textContent = text.replace(/\d+/, String(counter.value));
    };
    tl.to(counter, { value: Number(price.dataset.price), snap: "value", duration: 0.6, ease: "power2.out", onStart: write, onUpdate: write }, at + 0.7);
  });
  tl.from(pick(cell, "[data-button-pop]"), { opacity: 0, scale: 0.88, duration: 0.5, ease: EASE.pop, ...CLEAR }, at + 0.8);
  const link = pick(cell, "[data-link]");
  if (link.length > 0) tl.fromTo(link, { "--shop-line": 0 }, { "--shop-line": 1, duration: 0.5, ease: "power2.inOut", clearProps: "--shop-line" }, at + 0.8);
};

/** The whole section once, in the order of the brief. It starts hidden through `data-asleep` in the stylesheet. */
export function playEntrance(root: HTMLElement) {
  const tl = gsap.timeline();
  root.removeAttribute("data-asleep");
  enterHeader(tl, root);
  pick(root, "[data-rise]").forEach((rise, i) => {
    const at = CARDS_AT + i * CARD_STAGGER;
    tl.from(rise, { opacity: 0, y: 80, rotationX: 14, transformPerspective: 1800, duration: 1, ease: EASE.out, ...CLEAR }, at);
    enterCover(tl, rise, at + 0.3);
    enterText(tl, rise, at);
  });
  tl.from(pick(root, "[data-footnote]"), { opacity: 0, duration: 0.6, clearProps: "opacity" }, 1.8);
  return tl;
}
