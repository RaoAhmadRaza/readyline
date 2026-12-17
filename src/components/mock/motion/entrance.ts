import { EASE, gsap, SplitText } from "@/lib/motion";
import { typeIn } from "../../see-it-work/motion/enter";
import { pick } from "../../see-it-work/motion/setup";

const PANEL_PERSPECTIVE = 1800;

/** Plays once for the text and once for the panel, each when it comes into view. */
export function playEntrance(root: HTMLElement) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const body = SplitText.create(find("[data-body]"), { type: "words", aria: "none" });

  const text = gsap.timeline({ scrollTrigger: { trigger: find("[data-copy]"), start: "top 78%", once: true } });
  typeIn(text, [find("[data-eyebrow]")], 0, 0.5);
  text
    .from(pick(root, "[data-line]"), { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.12, clearProps: "transform" }, 0.2)
    .from(body.words, { opacity: 0, y: 14, duration: 0.5, ease: EASE.soft, stagger: 0.02 }, 0.6)
    .from(pick(root, "[data-pop]"), { opacity: 0, scale: 0.85, duration: 0.5, ease: EASE.pop, stagger: 0.06, clearProps: "transform,opacity" }, 0.9)
    .call(() => body.revert());

  gsap
    .timeline({ scrollTrigger: { trigger: find("[data-slot]"), start: "top 85%", once: true } })
    .from(find("[data-panel-intro]"), { opacity: 0, y: 60, rotationX: 8, transformPerspective: PANEL_PERSPECTIVE, duration: 0.9, ease: EASE.out, clearProps: "transform,opacity" })
    .from(find("[data-heading]"), { opacity: 0, x: -24, duration: 0.6, ease: EASE.soft, clearProps: "transform,opacity" }, 0.4)
    .from(find("[data-timer]"), { opacity: 0, x: 24, duration: 0.6, ease: EASE.soft, clearProps: "transform,opacity" }, 0.5);
}

export function playParallax(root: HTMLElement) {
  const through = { trigger: root, start: "top bottom", end: "bottom top", scrub: true };
  const drift = (selector: string, from: number, to: number) =>
    gsap.fromTo(root.querySelector(selector), { y: from }, { y: to, ease: "none", scrollTrigger: through });
  drift("[data-mock-cloud='top']", 0, -20);
  drift("[data-mock-cloud='bottom']", 0, -50);
  drift("[data-panel-scroll]", 30, -30);
}
