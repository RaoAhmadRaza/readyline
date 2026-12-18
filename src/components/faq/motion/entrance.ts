import { EASE, gsap, ScrollTrigger, SplitText } from "@/lib/motion";

const PARTS = "[data-eyebrow], [data-title], [data-rise], [data-support]";

/** The text column, then the sticker and the button under the cards. Plays once. */
export function enterText(root: HTMLElement) {
  const $ = gsap.utils.selector(root);
  const last = $("[data-slap], [data-show]");
  gsap.set([...$(PARTS), ...last], { opacity: 0 });
  gsap.set($("[data-underline-path]"), { drawSVG: "0%" });

  // Splits only when it plays, and puts the plain text back afterwards.
  const play = () => {
    const title = SplitText.create($("[data-split]"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
    gsap
      .timeline({ onComplete: () => title.revert() })
      .set($("[data-title]"), { clearProps: "opacity" }, 0)
      .fromTo($("[data-eyebrow]"), { y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE.soft, clearProps: "opacity,transform" }, 0)
      .from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.02 }, 0.1)
      .to($("[data-underline-path]"), { drawSVG: "100%", duration: 0.6, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, 0.7)
      .fromTo($("[data-rise]"), { y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE.soft, stagger: 0.08, clearProps: "opacity,transform" }, 0.5)
      .fromTo($("[data-support]"), { scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6, ease: EASE.pop, clearProps: "opacity,transform" }, 0.66)
      .to($("[data-slap]"), { opacity: 1, duration: 0.1, clearProps: "opacity" }, 1.2)
      .from($("[data-slap]"), { y: -60, rotation: -27, scale: 1.3, duration: 1, ease: EASE.spring, clearProps: "transform" }, 1.2)
      .to($("[data-show]"), { opacity: 1, duration: 0.5, clearProps: "opacity" }, 1.4);
  };
  ScrollTrigger.create({ trigger: root, start: "top 70%", once: true, onEnter: play });
}
