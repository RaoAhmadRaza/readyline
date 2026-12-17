import { EASE, gsap, ScrollTrigger, SplitText } from "@/lib/motion";

/** Types the eyebrow, lifts the title out of its masks and underlines "three". Plays once. */
export function enterHeading(root: HTMLElement) {
  const heading = root.querySelector<HTMLElement>("[data-heading]")!;
  const $ = gsap.utils.selector(heading);
  const eyebrow = $("[data-eyebrow]")[0];
  const underline = $("[data-underline-path]");
  const text = eyebrow.textContent!;
  gsap.set(heading, { opacity: 0 });
  gsap.set(underline, { drawSVG: "0%" });

  // Splits only when it plays, and puts the plain text back afterwards.
  const play = () => {
    const title = SplitText.create($("[data-split]"), { type: "words,chars", mask: "words", wordsClass: "split-word", aria: "none" });
    gsap
      .timeline({ onComplete: () => title.revert() })
      .set(heading, { clearProps: "opacity" })
      .fromTo(eyebrow, { text: "" }, { text, duration: 0.5, ease: "none" }, 0)
      .from(title.chars, { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.012 }, 0.15)
      .to(underline, { drawSVG: "100%", duration: 0.6, ease: "power2.inOut", clearProps: "strokeDasharray,strokeDashoffset" }, 1);
  };
  ScrollTrigger.create({ trigger: heading, start: "top 78%", once: true, onEnter: play });

  return () => {
    eyebrow.textContent = text;
  };
}
