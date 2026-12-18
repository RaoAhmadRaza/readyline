import { gsap } from "@/lib/motion";

const RISE = 0.5; // share of the window height: by the time it is done, 40% of the window shows this section

/** The colour climbs to the top of the section with the scroll, and its wave flattens on the way. */
export function raiseFlood(root: HTMLElement, hasWave: boolean) {
  const tl = gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: root, start: "top bottom", end: "top 60%", scrub: 0.6, invalidateOnRefresh: true },
    })
    .fromTo(root.querySelector("[data-flood]"), { y: () => window.innerHeight * RISE }, { y: 0, duration: 1 })
    // Its clouds appear as far as the colour has risen.
    .fromTo(root.querySelector("[data-tone='lime']"), { clipPath: () => `inset(${window.innerHeight * RISE}px 0px 0px)` }, { clipPath: "inset(0px 0px 0px)", duration: 1 }, 0);
  if (!hasWave) return;
  const wave = root.querySelector("[data-wave]");
  tl.fromTo(wave, { xPercent: -25 }, { xPercent: 0, duration: 1 }, 0).fromTo(wave, { scaleY: 1 }, { scaleY: 0, duration: 0.45, ease: "power1.in" }, 0.55);
}
