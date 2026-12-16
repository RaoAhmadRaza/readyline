import { EASE, gsap } from "@/lib/motion";

const all = (root: Element, selector: string) => gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector));

/** Highlight slides from row 1 to row 3, then the check draws. */
export const selectAnswer = (root: Element, immediateRender = false) =>
  gsap
    .timeline()
    .fromTo(all(root, "[data-highlight]"), { yPercent: -200 }, { yPercent: 0, duration: 0.6, ease: EASE.out, immediateRender })
    .fromTo(all(root, "[data-correct]"), { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender }, 0.35)
    .fromTo(all(root, "[data-check]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.3, ease: "power2.out", immediateRender }, 0.5);

/** Types the given code lines token by token at an even speed. */
export const typeLines = (lines: HTMLElement[], duration: number) => {
  const tokens = lines.flatMap((line) => all(line, "[data-token]"));
  const total = tokens.reduce((sum, token) => sum + token.dataset.token!.length, 0);
  const motion = gsap.timeline();
  tokens.forEach((token) => {
    const value = token.dataset.token!;
    token.textContent = "";
    motion.to(token, { text: { value, preserveSpaces: true }, duration: (duration * value.length) / total, ease: "none" });
  });
  return motion;
};
