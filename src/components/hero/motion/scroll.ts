import { gsap, ScrollTrigger } from "@/lib/motion";

const COMPACT_AFTER = 80;
const HIDE_AFTER = 600;

/** Nav state follows scroll position, with or without reduced motion. CSS does the transition. */
export function trackNav(nav: HTMLElement) {
  const update = ({ direction, scroll }: ScrollTrigger) => {
    const y = scroll();
    nav.toggleAttribute("data-compact", y > COMPACT_AFTER);
    nav.toggleAttribute("data-hidden", y > HIDE_AFTER && direction === 1);
  };
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: update, onRefresh: update });
}

/** Scrubbed exit: layers leave at different speeds as the hero scrolls away. */
export function scrubHero(root: HTMLElement, hero: HTMLElement) {
  const $ = gsap.utils.selector(root);
  const exit = gsap.timeline({
    defaults: { ease: "none", duration: 1 },
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.8, invalidateOnRefresh: true },
  });

  $("[data-scroll]").forEach((layer) => {
    if (layer.dataset.scroll === "headline") {
      exit.to(layer, { y: -80, opacity: 0.35 }, 0);
      return;
    }
    const slot = layer.closest<HTMLElement>("[data-slot]");
    const isSwitch = slot?.dataset.slot === "switch";
    exit.to(
      layer,
      {
        y: Number(layer.dataset.scroll),
        rotation: () => (slot && !isSwitch ? Number.parseFloat(getComputedStyle(slot).getPropertyValue("--r")) * 0.4 : 0),
        scale: isSwitch ? 0.92 : 1,
      },
      0,
    );
  });
  exit.to($("[data-scribble]"), { rotation: 4 }, 0);
  exit.to($("[data-stats-fade]"), { opacity: 0.6 }, 0);
}
