import { EASE, gsap } from "@/lib/motion";

const CHAR_SECONDS = 0.022;
const MAX_LINE_SECONDS = 0.5;

const MONO_ADVANCE = 0.6; // JetBrains Mono: every character is 0.6em wide

/** Where an element sits inside the caret's own positioning box. */
const offsetIn = (box: Element | null, element: HTMLElement): { left: number; top: number } => {
  if (element === box) return { left: 0, top: 0 };
  const parent = element.offsetParent as HTMLElement | null;
  const outer = parent ? offsetIn(box, parent) : { left: 0, top: 0 };
  return { left: outer.left + element.offsetLeft, top: outer.top + element.offsetTop };
};

/** Where the typed text ends. A wrapped line ends at the edge of its box. */
const typedWidth = (text: HTMLElement) =>
  Math.min(text.textContent.length * MONO_ADVANCE * Number.parseFloat(getComputedStyle(text).fontSize), text.offsetWidth);

/**
 * Types one line by uncovering it a character at a time, with the caret on the edge. The text itself
 * never changes, so it stays selectable and screen readers always get all of it.
 */
export const typeLine = (text: HTMLElement, caret: HTMLElement, duration: number) => {
  const start = () => offsetIn(caret.offsetParent, text);
  const clip = (right: number) => `inset(-6px ${right}px -6px 0px)`;
  const ease = `steps(${Math.max(1, text.textContent.length)})`;
  return gsap
    .timeline()
    .fromTo(text, { clipPath: () => clip(text.offsetWidth) }, { clipPath: () => clip(text.offsetWidth - typedWidth(text)), duration, ease, clearProps: "clipPath" }, 0)
    .fromTo(
      caret,
      { opacity: 1, x: () => start().left, y: () => start().top },
      { x: () => start().left + typedWidth(text), duration, ease, immediateRender: false },
      0,
    );
};

/**
 * Types the whole sample, line by line. Each number pops as its line starts. At the end the moving caret
 * hands over to one that CSS draws after the last character, so it stays there when the window changes size.
 */
export const typeCode = (root: HTMLElement, speed: number) => {
  const caret = root.querySelector<HTMLElement>("[data-caret]")!;
  const typing = gsap.timeline();
  const code = caret.parentElement!;
  typing.call(() => code.removeAttribute("data-typed"), undefined, 0);

  root.querySelectorAll<HTMLElement>("[data-line]").forEach((line, i) => {
    const start = `line-${i}`;
    typing.addLabel(start);
    typing.fromTo(
      line.querySelector("[data-number]"),
      { opacity: 0, scale: 0.4 },
      { opacity: 1, scale: 1, duration: 0.25, ease: EASE.pop, clearProps: "opacity,transform" },
      start,
    );
    const text = line.querySelector<HTMLElement>("[data-text]")!;
    if (text.textContent) {
      typing.add(typeLine(text, caret, Math.min(text.textContent.length * CHAR_SECONDS, MAX_LINE_SECONDS) / speed), start);
    }
  });
  return typing.set(caret, { opacity: 0 }).call(() => code.setAttribute("data-typed", ""));
};
