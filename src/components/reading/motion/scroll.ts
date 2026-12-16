import { gsap } from "@/lib/motion";

/** Parallax while the section passes. Everything is at rest when the section is centred. */
export function scrubSection(root: HTMLElement) {
  const $ = gsap.utils.selector(root);
  const pass = gsap.timeline({
    defaults: { ease: "none", duration: 1 },
    scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.8 },
  });
  pass.fromTo($("[data-scroll-card]"), { y: 40 }, { y: -40 }, 0);
  pass.fromTo($("[data-scroll-sticker]"), { rotation: 0 }, { rotation: 6 }, 0); // -12° at rest, so -12° to -6°
  $("[data-scroll-cloud]").forEach((cloud) => {
    const reach = Number(cloud.dataset.scrollCloud);
    pass.fromTo(cloud, { y: 0 }, { y: -reach }, 0);
  });
}
